import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";
import { prisma } from "@/lib/prisma";
import { checkIpRateLimit } from "@/lib/request-protection";

export const dynamic = "force-dynamic";

const schema = z.object({
  programId: z.string().min(8).max(100),
  weightKg: z.number().min(25).max(400).optional(),
  waistCm: z.number().min(30).max(250).optional(),
  adherence: z.number().int().min(0).max(100).optional(),
  metricValues: z.record(z.number().finite().min(-1000000).max(1000000)).optional(),
  trainingNotes: z.string().trim().max(2000).optional(),
  nutritionNotes: z.string().trim().max(2000).optional()
}).superRefine((data, ctx) => {
  if (
    data.weightKg === undefined &&
    data.waistCm === undefined &&
    data.adherence === undefined &&
    (!data.metricValues || Object.keys(data.metricValues).length === 0) &&
    !data.trainingNotes?.trim() &&
    !data.nutritionNotes?.trim()
  ) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "حداقل یک اندازه‌گیری، درصد پایبندی یا یادداشت لازم است." });
  }
});

async function clientAccount() {
  const { data: session } = await auth.getSession();
  const identity = session?.user as { role?: string; emailVerified?: boolean } | undefined;
  if (!identity || identity.role === "admin" || identity.emailVerified !== true) return null;
  return getVerifiedClientAccount();
}

function serializeCheckIn(item: {
  id: string;
  programId: string;
  checkInDate: Date;
  weightKg: { toString(): string } | null;
  waistCm: { toString(): string } | null;
  adherence: number | null;
  metricValues: unknown;
  trainingNotes: string | null;
  nutritionNotes: string | null;
}) {
  return {
    id: item.id,
    programId: item.programId,
    checkInDate: item.checkInDate.toISOString(),
    weightKg: item.weightKg ? Number(item.weightKg.toString()) : null,
    waistCm: item.waistCm ? Number(item.waistCm.toString()) : null,
    adherence: item.adherence,
    metricValues: item.metricValues,
    trainingNotes: item.trainingNotes,
    nutritionNotes: item.nutritionNotes
  };
}

export async function GET() {
  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "برای مشاهده گزارش‌ها وارد حساب تأییدشده شو." }, { status: 401 });

  try {
    const programs = await prisma.clientProgram.findMany({
      where: {
        userId: account.id,
        status: { in: ["DRAFT", "ACTIVE", "PAUSED", "COMPLETED"] }
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        kind: true,
        durationMonths: true,
        status: true,
        startsAt: true,
        endsAt: true,
        outcomeMetrics: true,
        measurementMethod: true,
        reviewPeriodDays: true,
        minimumAdherencePercent: true,
        agreementAcceptedAt: true,
        refundReviewStatus: true,
        refundReviewReason: true,
        refundReviewDecision: true,
        refundReviewRequestedAt: true,
        refundReviewReviewedAt: true,
        checkIns: { orderBy: { checkInDate: "desc" }, take: 8 }
      }
    });
    return NextResponse.json({
      programs: programs.map(program => ({
        id: program.id,
        kind: program.kind,
        durationMonths: program.durationMonths,
        status: program.status,
        startsAt: program.startsAt?.toISOString() ?? null,
        endsAt: program.endsAt?.toISOString() ?? null,
        outcomeMetrics: program.outcomeMetrics,
        measurementMethod: program.measurementMethod,
        reviewPeriodDays: program.reviewPeriodDays,
        minimumAdherencePercent: program.minimumAdherencePercent,
        agreementAcceptedAt: program.agreementAcceptedAt?.toISOString() ?? null,
        refundReviewStatus: program.refundReviewStatus,
        refundReviewReason: program.refundReviewReason,
        refundReviewDecision: program.refundReviewDecision,
        refundReviewRequestedAt: program.refundReviewRequestedAt?.toISOString() ?? null,
        refundReviewReviewedAt: program.refundReviewReviewedAt?.toISOString() ?? null,
        checkIns: program.checkIns.map(serializeCheckIn)
      }))
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("TANORA client check-in fetch failed", error);
    return NextResponse.json({ error: "بارگذاری گزارش‌ها ناموفق بود." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const limit = await checkIpRateLimit(request, "ORDER_CREATE_LIMITER", "weekly-check-in");
  if (limit === "limited") return NextResponse.json({ error: "تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کن." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس ثبت گزارش موقتاً در دسترس نیست." }, { status: 503 });

  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "ابتدا وارد حساب تأییدشده شو." }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "اطلاعات گزارش معتبر نیست." }, { status: 400 });
  }

  const data = parsed.data;
  try {
    const program = await prisma.clientProgram.findFirst({
      where: { id: data.programId, userId: account.id, status: { in: ["ACTIVE", "PAUSED"] } },
      select: {
        id: true,
        startsAt: true,
        outcomeMetrics: true,
        agreementAcceptedAt: true
      }
    });
    if (!program) return NextResponse.json({ error: "برنامه فعال یا متوقف‌شده‌ای برای این حساب پیدا نشد." }, { status: 404 });
    if (program.startsAt && program.startsAt > new Date()) {
      return NextResponse.json({ error: "بازه اجرای برنامه هنوز شروع نشده است." }, { status: 409 });
    }

    const metrics = Array.isArray(program.outcomeMetrics)
      ? program.outcomeMetrics as Array<{ key: string; label?: string }>
      : [];
    if (metrics.length > 0) {
      if (!program.agreementAcceptedAt) {
        return NextResponse.json({ error: "توافق نتیجه این برنامه هنوز توسط مشتری پذیرفته نشده است." }, { status: 409 });
      }
      if (data.adherence === undefined) {
        return NextResponse.json({ error: "درصد پایبندی برای گزارش‌های این برنامه الزامی است." }, { status: 400 });
      }
      const values = data.metricValues || {};
      const missing = metrics.find(metric => typeof values[metric.key] !== "number");
      if (missing) {
        return NextResponse.json({ error: `مقدار شاخص «${missing.label || missing.key}» را وارد کن.` }, { status: 400 });
      }
      if (Object.keys(values).some(key => !metrics.some(metric => metric.key === key))) {
        return NextResponse.json({ error: "گزارش شامل شاخص ناشناخته است." }, { status: 400 });
      }
    }

    const windowStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recent = await prisma.checkIn.findFirst({
      where: { userId: account.id, programId: program.id, checkInDate: { gte: windowStart } },
      orderBy: { checkInDate: "desc" },
      select: { checkInDate: true }
    });
    if (recent) {
      const nextAllowedAt = new Date(recent.checkInDate.getTime() + 7 * 24 * 60 * 60 * 1000);
      return NextResponse.json({
        error: "برای هر برنامه فقط یک گزارش در هر ۷ روز ثبت می‌شود.",
        nextAllowedAt: nextAllowedAt.toISOString()
      }, { status: 429 });
    }

    const checkIn = await prisma.checkIn.create({
      data: {
        userId: account.id,
        programId: program.id,
        weightKg: data.weightKg ?? null,
        waistCm: data.waistCm ?? null,
        adherence: data.adherence ?? null,
        metricValues: data.metricValues ?? undefined,
        trainingNotes: data.trainingNotes?.trim() || null,
        nutritionNotes: data.nutritionNotes?.trim() || null
      }
    });
    return NextResponse.json({ ok: true, checkIn: serializeCheckIn(checkIn) }, {
      status: 201,
      headers: { "Cache-Control": "private, no-store" }
    });
  } catch (error) {
    console.error("TANORA client check-in create failed", error);
    return NextResponse.json({ error: "ثبت گزارش هفتگی ناموفق بود." }, { status: 503 });
  }
}
