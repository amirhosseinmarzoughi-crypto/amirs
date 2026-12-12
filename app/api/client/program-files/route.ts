import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";
import { prisma } from "@/lib/prisma";
import {
  createPrivateDownloadUrl,
  isPrivateStorageConfigured,
  isProgramFileKey
} from "@/lib/private-storage";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { data: session } = await auth.getSession();
  const identity = session?.user as { role?: string; emailVerified?: boolean } | undefined;
  if (!identity || identity.role === "admin" || identity.emailVerified !== true) {
    return NextResponse.json({ error: "برای دریافت برنامه وارد حساب تأییدشده شو." }, { status: 401 });
  }

  const account = await getVerifiedClientAccount();
  if (!account) return NextResponse.json({ error: "حساب مشتری تأییدشده پیدا نشد." }, { status: 401 });
  if (!isPrivateStorageConfigured()) {
    return NextResponse.json({ error: "کلیدهای فضای خصوصی هنوز روی Worker تنظیم نشده‌اند." }, { status: 503 });
  }

  const programId = request.nextUrl.searchParams.get("programId") || "";
  const kind = request.nextUrl.searchParams.get("kind");
  const mode = request.nextUrl.searchParams.get("mode") === "download" ? "attachment" : "inline";
  if (programId.length < 8 || programId.length > 100 || (kind !== "nutrition" && kind !== "training")) {
    return NextResponse.json({ error: "درخواست فایل معتبر نیست." }, { status: 400 });
  }

  try {
    const program = await prisma.clientProgram.findFirst({
      where: {
        id: programId,
        userId: account.id,
        status: { in: ["ACTIVE", "PAUSED", "COMPLETED"] }
      },
      select: { id: true, nutritionPlan: true, trainingPlan: true }
    });
    if (!program) return NextResponse.json({ error: "برنامه‌ای با این شناسه برای این حساب پیدا نشد." }, { status: 404 });

    const plan = kind === "nutrition" ? program.nutritionPlan : program.trainingPlan;
    const planObject = plan && typeof plan === "object" && !Array.isArray(plan)
      ? plan as Record<string, unknown>
      : {};
    const objectKey = typeof planObject.fileObjectKey === "string" ? planObject.fileObjectKey : "";
    if (!objectKey || !isProgramFileKey(objectKey, program.id)) {
      return NextResponse.json({ error: "فایل PDF برای این بخش ثبت نشده است." }, { status: 404 });
    }

    const fileName = kind === "nutrition" ? "Nutrition-plan.pdf" : "Training-plan.pdf";
    const signedUrl = await createPrivateDownloadUrl(objectKey, mode, fileName);
    return NextResponse.redirect(signedUrl, {
      status: 302,
      headers: {
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer"
      }
    });
  } catch (error) {
    console.error("TANORA client program file access failed", error);
    return NextResponse.json({ error: "دریافت فایل برنامه ناموفق بود." }, { status: 503 });
  }
}
