import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import {
  deletePrivateObject,
  isPrivateStorageConfigured,
  isValidPdf,
  MAX_PROGRAM_PDF_BYTES,
  privateProgramFileKey,
  putPrivateObject,
  PrivateStorageNotConfiguredError
} from "@/lib/private-storage";

export const dynamic = "force-dynamic";

async function adminSession() {
  const { data: session } = await auth.getSession();
  const user = session?.user as { id?: string; role?: string } | undefined;
  return user?.role === "admin" && user.id ? user : null;
}

export async function POST(request: Request) {
  const admin = await adminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی مدیریت لازم است." }, { status: 403 });
  if (!isPrivateStorageConfigured()) {
    return NextResponse.json({ error: "کلیدهای فضای خصوصی هنوز روی Worker تنظیم نشده‌اند." }, { status: 503 });
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength && contentLength > MAX_PROGRAM_PDF_BYTES + 1024 * 1024) {
    return NextResponse.json({ error: "حجم درخواست بیش از حد مجاز است." }, { status: 413 });
  }

  let uploadedKey = "";
  try {
    const form = await request.formData();
    const programId = form.get("programId");
    const kind = form.get("kind");
    const file = form.get("file");

    if (typeof programId !== "string" || programId.length < 8 || programId.length > 100) {
      return NextResponse.json({ error: "شناسه برنامه معتبر نیست." }, { status: 400 });
    }
    if (kind !== "nutrition" && kind !== "training") {
      return NextResponse.json({ error: "نوع فایل باید غذایی یا تمرینی باشد." }, { status: 400 });
    }
    if (!(file instanceof File) || file.type !== "application/pdf") {
      return NextResponse.json({ error: "فقط فایل PDF قابل قبول است." }, { status: 400 });
    }
    if (file.size < 5 || file.size > MAX_PROGRAM_PDF_BYTES) {
      return NextResponse.json({ error: "حجم PDF باید کمتر از ۲۰ مگابایت باشد." }, { status: 400 });
    }

    const program = await prisma.clientProgram.findUnique({
      where: { id: programId },
      select: { id: true, status: true, nutritionPlan: true, trainingPlan: true }
    });
    if (!program || program.status === "CANCELLED") {
      return NextResponse.json({ error: "برنامه مشتری پیدا نشد یا لغو شده است." }, { status: 404 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isValidPdf(bytes)) {
      return NextResponse.json({ error: "محتوای فایل، PDF معتبر نیست." }, { status: 400 });
    }

    const oldPlan = kind === "nutrition" ? program.nutritionPlan : program.trainingPlan;
    const planObject = oldPlan && typeof oldPlan === "object" && !Array.isArray(oldPlan)
      ? oldPlan as Record<string, unknown>
      : {};
    const oldObjectKey = typeof planObject.fileObjectKey === "string" ? planObject.fileObjectKey : null;

    uploadedKey = privateProgramFileKey(program.id);
    await putPrivateObject(uploadedKey, bytes, "application/pdf");

    const fileName = kind === "nutrition" ? "Nutrition-plan.pdf" : "Training-plan.pdf";
    const nextPlan = {
      ...planObject,
      fileObjectKey: uploadedKey,
      fileName,
      fileByteSize: bytes.byteLength
    };

    await prisma.$transaction([
      prisma.clientProgram.update({
        where: { id: program.id },
        data: kind === "nutrition"
          ? { nutritionPlan: nextPlan as Prisma.InputJsonValue }
          : { trainingPlan: nextPlan as Prisma.InputJsonValue }
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "CLIENT_PROGRAM_FILE_ATTACHED",
          entityType: "ClientProgram",
          entityId: program.id,
          metadata: { kind, fileName, byteSize: bytes.byteLength }
        }
      })
    ]);

    if (oldObjectKey?.startsWith(`programs/${program.id}/`) && oldObjectKey !== uploadedKey) {
      await deletePrivateObject(oldObjectKey).catch(error => {
        console.error("TANORA replaced program PDF cleanup failed", error);
      });
    }

    return NextResponse.json({
      ok: true,
      kind,
      fileName,
      byteSize: bytes.byteLength
    }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (uploadedKey) await deletePrivateObject(uploadedKey).catch(() => undefined);
    if (error instanceof PrivateStorageNotConfiguredError) {
      return NextResponse.json({ error: "فضای خصوصی هنوز به سایت وصل نشده است." }, { status: 503 });
    }
    console.error("TANORA admin program PDF upload failed", error);
    return NextResponse.json({ error: "بارگذاری فایل برنامه ناموفق بود." }, { status: 503 });
  }
}
