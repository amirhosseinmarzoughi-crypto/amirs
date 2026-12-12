import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { createPrivateDownloadUrl, isPrivateStorageConfigured, PrivateStorageNotConfiguredError } from "@/lib/private-storage";

export const dynamic = "force-dynamic";

async function adminSession() {
  const { data: session } = await auth.getSession();
  const user = session?.user as { id?: string; role?: string } | undefined;
  return user?.role === "admin" ? user : null;
}

export async function GET() {
  if (!(await adminSession())) {
    return NextResponse.json({ error: "دسترسی مدیریت لازم است." }, { status: 403 });
  }
  if (!isPrivateStorageConfigured()) {
    return NextResponse.json({ error: "کلیدهای فضای خصوصی هنوز روی Worker تنظیم نشده‌اند." }, { status: 503 });
  }

  try {
    const photos = await prisma.progressPhoto.findMany({
      where: { deletedAt: null },
      orderBy: { uploadedAt: "desc" },
      take: 100,
      include: {
        user: { select: { fullName: true, email: true } },
        program: { select: { kind: true, durationMonths: true } }
      }
    });

    const results = await Promise.all(photos.map(async photo => ({
      id: photo.id,
      clientName: photo.user.fullName || photo.user.email || "مشتری",
      clientEmail: photo.user.email,
      contentType: photo.contentType,
      byteSize: photo.byteSize,
      uploadedAt: photo.uploadedAt.toISOString(),
      programKind: photo.program?.kind ?? null,
      durationMonths: photo.program?.durationMonths ?? null,
      url: await createPrivateDownloadUrl(photo.objectKey)
    })));

    return NextResponse.json({ photos: results }, {
      headers: { "Cache-Control": "private, no-store" }
    });
  } catch (error) {
    if (error instanceof PrivateStorageNotConfiguredError) {
      return NextResponse.json({ error: "کلیدهای فضای خصوصی هنوز روی Worker تنظیم نشده‌اند." }, { status: 503 });
    }
    console.error("TANORA admin progress photo fetch failed", error);
    return NextResponse.json({ error: "بارگذاری عکس‌های پیشرفت ناموفق بود." }, { status: 503 });
  }
}
