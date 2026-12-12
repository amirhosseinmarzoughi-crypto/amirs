import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";
import { prisma } from "@/lib/prisma";
import { checkIpRateLimit } from "@/lib/request-protection";
import {
  createPrivateDownloadUrl,
  deletePrivateObject,
  isOwnedProgressKey,
  isPrivateStorageConfigured,
  isValidProgressImage,
  MAX_PROGRESS_PHOTO_BYTES,
  privateObjectKey,
  progressPhotoExtensions,
  putPrivateObject,
  PrivateStorageNotConfiguredError
} from "@/lib/private-storage";

export const dynamic = "force-dynamic";

async function clientAccount() {
  const { data: session } = await auth.getSession();
  const identity = session?.user as { role?: string; emailVerified?: boolean } | undefined;
  if (!identity || identity.role === "admin" || identity.emailVerified !== true) return null;
  return getVerifiedClientAccount();
}

async function validProgram(programId: string | undefined, userId: string) {
  if (!programId) return null;
  return prisma.clientProgram.findFirst({
    where: { id: programId, userId, status: { in: ["ACTIVE", "PAUSED"] } },
    select: { id: true }
  });
}

function storageUnavailable(error: unknown) {
  if (error instanceof PrivateStorageNotConfiguredError) {
    return NextResponse.json({ error: "فضای خصوصی هنوز به سایت وصل نشده است. فعلاً عکس ارسال نکن." }, { status: 503 });
  }
  console.error("TANORA private progress photo storage failed", error);
  return NextResponse.json({ error: "عملیات عکس پیشرفت انجام نشد. دوباره تلاش کن." }, { status: 503 });
}

export async function GET() {
  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "برای مشاهده عکس‌ها وارد حساب تأییدشده شو." }, { status: 401 });
  if (!isPrivateStorageConfigured()) return NextResponse.json({ error: "کلیدهای فضای خصوصی هنوز روی Worker تنظیم نشده‌اند." }, { status: 503 });

  try {
    const [photos, programs] = await Promise.all([
      prisma.progressPhoto.findMany({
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
      }),
      prisma.clientProgram.findMany({
        where: { userId: account.id, status: { in: ["ACTIVE", "PAUSED"] } },
        orderBy: { updatedAt: "desc" },
        select: { id: true, kind: true, durationMonths: true }
      })
    ]);

    const results = await Promise.all(photos.map(async photo => ({
      id: photo.id,
      contentType: photo.contentType,
      byteSize: photo.byteSize,
      uploadedAt: photo.uploadedAt.toISOString(),
      programId: photo.programId,
      url: await createPrivateDownloadUrl(photo.objectKey)
    })));

    return NextResponse.json({
      photos: results,
      programs
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return storageUnavailable(error);
  }
}

export async function POST(request: Request) {
  const limit = await checkIpRateLimit(request, "ORDER_CREATE_LIMITER", "progress-photo");
  if (limit === "limited") return NextResponse.json({ error: "تعداد درخواست‌های بارگذاری زیاد است. کمی بعد تلاش کن." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس بارگذاری موقتاً در دسترس نیست." }, { status: 503 });

  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "ابتدا وارد حساب تأییدشده شو." }, { status: 401 });
  if (!isPrivateStorageConfigured()) return NextResponse.json({ error: "کلیدهای فضای خصوصی هنوز روی Worker تنظیم نشده‌اند." }, { status: 503 });

  let objectKey = "";
  try {
    const form = await request.formData();
    const file = form.get("file");
    const consent = form.get("consent") === "true";
    const programValue = form.get("programId");
    const programId = typeof programValue === "string" && programValue.trim() ? programValue.trim() : undefined;

    if (!consent) return NextResponse.json({ error: "برای ذخیره عکس باید رضایت حریم خصوصی را تأیید کنی." }, { status: 400 });
    if (programId && !z.string().min(8).max(100).safeParse(programId).success) {
      return NextResponse.json({ error: "شناسه برنامه معتبر نیست." }, { status: 400 });
    }
    if (!(file instanceof File)) return NextResponse.json({ error: "یک فایل تصویری انتخاب کن." }, { status: 400 });
    if (!Object.hasOwn(progressPhotoExtensions, file.type)) {
      return NextResponse.json({ error: "فقط تصاویر JPEG، PNG و WebP قابل قبول هستند." }, { status: 400 });
    }
    if (file.size < 1 || file.size > MAX_PROGRESS_PHOTO_BYTES) {
      return NextResponse.json({ error: "حجم فایل باید حداکثر ۱۰ مگابایت باشد." }, { status: 400 });
    }

    const program = await validProgram(programId, account.id);
    if (programId && !program) {
      return NextResponse.json({ error: "برنامه انتخاب‌شده متعلق به این حساب یا فعال نیست." }, { status: 404 });
    }

    const currentPhotoCount = await prisma.progressPhoto.count({ where: { userId: account.id, deletedAt: null } });
    if (currentPhotoCount >= 40) return NextResponse.json({ error: "برای هر حساب حداکثر ۴۰ عکس پیشرفت نگهداری می‌شود. برای افزودن عکس جدید، یکی از عکس‌های قبلی را حذف کن." }, { status: 409 });

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isValidProgressImage(file.type, bytes)) {
      return NextResponse.json({ error: "محتوای فایل با نوع تصویر اعلام‌شده مطابقت ندارد." }, { status: 400 });
    }

    const extension = progressPhotoExtensions[file.type];
    objectKey = privateObjectKey(account.id, extension);
    await putPrivateObject(objectKey, bytes, file.type);

    const photo = await prisma.progressPhoto.create({
      data: {
        userId: account.id,
        programId: program?.id ?? null,
        objectKey,
        contentType: file.type,
        byteSize: bytes.byteLength,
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
    if (objectKey) await deletePrivateObject(objectKey).catch(() => undefined);
    return storageUnavailable(error);
  }
}

export async function DELETE(request: Request) {
  const limit = await checkIpRateLimit(request, "PAYMENT_REPORT_LIMITER", "progress-photo-delete");
  if (limit === "limited") return NextResponse.json({ error: "درخواست‌های حذف بیش از حد مجاز است." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس حذف موقتاً در دسترس نیست." }, { status: 503 });

  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "ابتدا وارد حساب تأییدشده شو." }, { status: 401 });
  if (!isPrivateStorageConfigured()) return NextResponse.json({ error: "کلیدهای فضای خصوصی هنوز روی Worker تنظیم نشده‌اند." }, { status: 503 });

  const parsed = z.object({ id: z.string().min(8).max(100) })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "شناسه عکس معتبر نیست." }, { status: 400 });

  try {
    const photo = await prisma.progressPhoto.findFirst({
      where: { id: parsed.data.id, userId: account.id, deletedAt: null },
      select: { id: true, objectKey: true }
    });
    if (!photo || !isOwnedProgressKey(photo.objectKey, account.id)) {
      return NextResponse.json({ error: "عکس پیدا نشد." }, { status: 404 });
    }

    await deletePrivateObject(photo.objectKey);
    await prisma.progressPhoto.update({
      where: { id: photo.id },
      data: { deletedAt: new Date() }
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return storageUnavailable(error);
  }
}
