import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";
import { prisma } from "@/lib/prisma";
import { checkIpRateLimit } from "@/lib/request-protection";
import {
  createPrivateDownloadUrl,
  createPrivateUploadUrl,
  deletePrivateObject,
  inspectPrivateObject,
  isOwnedProgressKey,
  MAX_PROGRESS_PHOTO_BYTES,
  privateObjectKey,
  progressPhotoExtensions,
  PrivateStorageNotConfiguredError
} from "@/lib/private-storage";

export const dynamic = "force-dynamic";

const imageTypes = ["image/jpeg", "image/png", "image/webp"] as const;

const startSchema = z.object({
  action: z.literal("start"),
  consent: z.literal(true),
  contentType: z.enum(imageTypes),
  byteSize: z.number().int().positive().max(MAX_PROGRESS_PHOTO_BYTES),
  programId: z.string().min(8).max(100).optional()
});

const completeSchema = z.object({
  action: z.literal("complete"),
  consent: z.literal(true),
  objectKey: z.string().min(20).max(300),
  programId: z.string().min(8).max(100).optional()
});

const requestSchema = z.discriminatedUnion("action", [startSchema, completeSchema]);

async function clientAccount() {
  const { data: session } = await auth.getSession();
  const identity = session?.user as { role?: string; emailVerified?: boolean } | undefined;
  if (!identity || identity.role === "admin" || identity.emailVerified !== true) return null;
  return getVerifiedClientAccount();
}

async function validProgram(programId: string | undefined, userId: string) {
  if (!programId) return null;
  const program = await prisma.clientProgram.findFirst({
    where: { id: programId, userId, status: { in: ["ACTIVE", "PAUSED"] } },
    select: { id: true }
  });
  return program;
}

function unavailable(error: unknown) {
  if (error instanceof PrivateStorageNotConfiguredError) {
    return NextResponse.json({ error: "فضای خصوصی هنوز به سایت وصل نشده است. فعلاً عکس ارسال نکن." }, { status: 503 });
  }
  console.error("TANORA private progress photo storage failed", error);
  return NextResponse.json({ error: "عملیات عکس پیشرفت انجام نشد. دوباره تلاش کن." }, { status: 503 });
}

export async function GET() {
  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "برای مشاهده عکس‌ها وارد حساب تأییدشده شو." }, { status: 401 });

  try {
    const photos = await prisma.progressPhoto.findMany({
      where: { userId: account.id, deletedAt: null },
      orderBy: { uploadedAt: "desc" },
      take: 40,
      select: {
        id: true,
        objectKey: true,
        contentType: true,
        byteSize: true,
        uploadedAt: true,
        programId: true
      }
    });
    const results = await Promise.all(photos.map(async photo => ({
      id: photo.id,
      contentType: photo.contentType,
      byteSize: photo.byteSize,
      uploadedAt: photo.uploadedAt.toISOString(),
      programId: photo.programId,
      url: await createPrivateDownloadUrl(photo.objectKey)
    })));
    return NextResponse.json({ photos: results }, {
      headers: { "Cache-Control": "private, no-store" }
    });
  } catch (error) {
    return unavailable(error);
  }
}

export async function POST(request: Request) {
  const limit = await checkIpRateLimit(request, "ORDER_CREATE_LIMITER", "progress-photo");
  if (limit === "limited") return NextResponse.json({ error: "تعداد درخواست‌های بارگذاری زیاد است. کمی بعد تلاش کن." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس بارگذاری موقتاً در دسترس نیست." }, { status: 503 });

  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "ابتدا وارد حساب تأییدشده شو." }, { status: 401 });

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "اطلاعات فایل معتبر نیست." }, { status: 400 });
  }

  try {
    const data = parsed.data;
    const program = await validProgram(data.programId, account.id);
    if (data.programId && !program) {
      return NextResponse.json({ error: "برنامه انتخاب‌شده برای این حساب فعال نیست." }, { status: 404 });
    }

    if (data.action === "start") {
      const extension = progressPhotoExtensions[data.contentType];
      const objectKey = privateObjectKey(account.id, extension);
      const uploadUrl = await createPrivateUploadUrl(objectKey, data.contentType);
      return NextResponse.json({
        uploadUrl,
        objectKey,
        headers: { "Content-Type": data.contentType },
        expiresInSeconds: 300
      }, { headers: { "Cache-Control": "private, no-store" } });
    }

    if (!isOwnedProgressKey(data.objectKey, account.id)) {
      return NextResponse.json({ error: "شناسه فایل معتبر نیست." }, { status: 400 });
    }

    const file = await inspectPrivateObject(data.objectKey);
    if (
      !file.contentType ||
      !Object.hasOwn(progressPhotoExtensions, file.contentType) ||
      !file.byteSize ||
      file.byteSize < 1 ||
      file.byteSize > MAX_PROGRESS_PHOTO_BYTES
    ) {
      await deletePrivateObject(data.objectKey).catch(() => undefined);
      return NextResponse.json({ error: "نوع یا اندازه فایل قابل قبول نیست." }, { status: 400 });
    }

    const existing = await prisma.progressPhoto.findUnique({
      where: { objectKey: data.objectKey },
      select: { id: true }
    });
    if (existing) return NextResponse.json({ error: "این عکس قبلاً ثبت شده است." }, { status: 409 });

    const photo = await prisma.progressPhoto.create({
      data: {
        userId: account.id,
        programId: program?.id ?? null,
        objectKey: data.objectKey,
        contentType: file.contentType,
        byteSize: file.byteSize,
        consentAt: new Date()
      },
      select: { id: true, contentType: true, byteSize: true, uploadedAt: true, programId: true }
    });
    return NextResponse.json({
      ok: true,
      photo: {
        id: photo.id,
        contentType: photo.contentType,
        byteSize: photo.byteSize,
        uploadedAt: photo.uploadedAt.toISOString(),
        programId: photo.programId
      }
    }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return unavailable(error);
  }
}

export async function DELETE(request: Request) {
  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "ابتدا وارد حساب تأییدشده شو." }, { status: 401 });

  const parsed = z.object({ id: z.string().min(8).max(100) })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "شناسه عکس معتبر نیست." }, { status: 400 });

  try {
    const photo = await prisma.progressPhoto.findFirst({
      where: { id: parsed.data.id, userId: account.id, deletedAt: null },
      select: { id: true, objectKey: true }
    });
    if (!photo) return NextResponse.json({ error: "عکس پیدا نشد." }, { status: 404 });

    await deletePrivateObject(photo.objectKey);
    await prisma.progressPhoto.update({
      where: { id: photo.id },
      data: { deletedAt: new Date() }
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return unavailable(error);
  }
}
