import { NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";
import { checkIpRateLimit } from "@/lib/request-protection";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type OutcomeMetric = { key: string; label: string; unit: string; baselineValue: number; direction: "INCREASE" | "DECREASE" };

function metricRecord(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result: Record<string, number> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item !== "number" || !Number.isFinite(item)) return null;
    result[key] = item;
  }
  return result;
}

const schema = z.object({
  programId: z.string().min(8).max(100),
  reason: z.string().trim().min(15).max(2000)
});

export async function POST(request: Request) {
  const limit = await checkIpRateLimit(request, "ORDER_LOOKUP_LIMITER", "refund-review");
  if (limit === "limited") return NextResponse.json({ error: "تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کن." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس ثبت درخواست بازبینی موقتاً در دسترس نیست." }, { status: 503 });

  const account = await getVerifiedClientAccount();
  if (!account) return NextResponse.json({ error: "برای ثبت درخواست بازبینی، ابتدا وارد حساب تأییدشده شو." }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "اطلاعات درخواست معتبر نیست." }, { status: 400 });

  try {
    const program = await prisma.clientProgram.findFirst({
      where: { id: parsed.data.programId, userId: account.id },
      select: {
        id: true, userId: true, status: true, startsAt: true, durationMonths: true,
        outcomeMetrics: true, reviewPeriodDays: true, minimumAdherencePercent: true,
        agreementAcceptedAt: true, refundReviewStatus: true
      }
    });
    if (!program) return NextResponse.json({ error: "برنامه پیدا نشد." }, { status: 404 });
    if (!program.agreementAcceptedAt || !program.startsAt || !program.reviewPeriodDays || !program.minimumAdherencePercent) {
      return NextResponse.json({ error: "برای این برنامه توافق قابل ارزیابی ثبت نشده است." }, { status: 409 });
    }
    if (!["ACTIVE", "COMPLETED"].includes(program.status)) {
      return NextResponse.json({ error: "درخواست بازبینی فقط برای برنامه فعال یا تکمیل‌شده قابل ثبت است." }, { status: 409 });
    }
    if (program.refundReviewStatus !== "NONE") {
      return NextResponse.json({ error: "برای این برنامه قبلاً درخواست بازبینی ثبت شده یا بررسی آن به پایان رسیده است." }, { status: 409 });
    }

    const reviewEndsAt = new Date(program.startsAt.getTime() + program.reviewPeriodDays * 24 * 60 * 60 * 1000);
    if (new Date() < reviewEndsAt) {
      return NextResponse.json({
        error: "بازه ارزیابی هنوز به پایان نرسیده است.",
        reviewAvailableAt: reviewEndsAt.toISOString()
      }, { status: 409 });
    }

    const metrics = Array.isArray(program.outcomeMetrics)
      ? program.outcomeMetrics as OutcomeMetric[]
      : [];
    if (!metrics.length) return NextResponse.json({ error: "شاخص‌های توافق‌شده پیدا نشدند." }, { status: 409 });

    const checkIns = await prisma.checkIn.findMany({
      where: {
        programId: program.id,
        userId: account.id,
        checkInDate: { gte: program.startsAt, lte: reviewEndsAt }
      },
      orderBy: { checkInDate: "asc" },
      select: { id: true, checkInDate: true, adherence: true, metricValues: true }
    });

    const dayMs = 24 * 60 * 60 * 1000;
    const expectedWeeks = Math.floor(program.reviewPeriodDays / 7);
    for (let week = 1; week <= expectedWeeks; week++) {
      const dueAt = new Date(program.startsAt.getTime() + week * 7 * dayMs);
      const from = new Date(dueAt.getTime() - 3 * dayMs);
      const to = new Date(dueAt.getTime() + 3 * dayMs);
      const report = checkIns.find(item => item.checkInDate >= from && item.checkInDate <= to);
      if (!report) {
        return NextResponse.json({ error: `گزارش هفته ${week} ثبت نشده است؛ ابتدا همه گزارش‌های هفتگی توافق‌شده را تکمیل کن.` }, { status: 409 });
      }
      if (report.adherence === null || report.adherence < program.minimumAdherencePercent) {
        return NextResponse.json({
          error: `در گزارش هفته ${week} حداقل پایبندی توافق‌شده (${program.minimumAdherencePercent}٪) ثبت نشده است.`
        }, { status: 409 });
      }
      const values = metricRecord(report.metricValues);
      if (!values || metrics.some(metric => typeof values[metric.key] !== "number")) {
        return NextResponse.json({ error: `اندازه‌گیری همه شاخص‌های توافق‌شده در گزارش هفته ${week} ثبت نشده است.` }, { status: 409 });
      }
    }

    const finalReport = checkIns[checkIns.length - 1];
    const finalMetricValues = metricRecord(finalReport?.metricValues);
    if (!finalMetricValues || metrics.some(metric => typeof finalMetricValues[metric.key] !== "number")) {
      return NextResponse.json({ error: "اندازه‌گیری نهایی همه شاخص‌های توافق‌شده ثبت نشده است." }, { status: 409 });
    }
    const anyMetricImproved = metrics.some(metric => {
      const finalValue = finalMetricValues[metric.key];
      return metric.direction === "INCREASE"
        ? finalValue > metric.baselineValue
        : finalValue < Number((metric as unknown as { baselineValue: number }).baselineValue);
    });
    if (anyMetricImproved) {
      return NextResponse.json({
        error: "در مقادیر پایان دوره، دست‌کم یکی از شاخص‌های توافق‌شده بهبود نشان می‌دهد؛ بنابراین شرط نبود بهبود برای ثبت این درخواست برقرار نیست."
      }, { status: 409 });
    }

    const created = await prisma.$transaction(async tx => {
      const updated = await tx.clientProgram.updateMany({
        where: { id: program.id, userId: account.id, refundReviewStatus: "NONE" },
        data: {
          refundReviewStatus: "REQUESTED",
          refundReviewReason: parsed.data.reason,
          refundReviewRequestedAt: new Date()
        }
      });
      if (updated.count !== 1) throw new Error("REVIEW_ALREADY_SUBMITTED");
      await tx.auditLog.create({
        data: {
          actorId: account.id,
          action: "CLIENT_REFUND_REVIEW_REQUESTED",
          entityType: "ClientProgram",
          entityId: program.id,
          metadata: {
            reason: parsed.data.reason,
            reviewPeriodDays: program.reviewPeriodDays,
            checkInsCount: checkIns.length,
            latestMetricValues: metricRecord(checkIns[checkIns.length - 1]?.metricValues)
          }
        }
      });
      return tx.clientProgram.findUnique({ where: { id: program.id }, select: { refundReviewStatus: true, refundReviewRequestedAt: true } });
    });

    return NextResponse.json({
      ok: true,
      status: created?.refundReviewStatus,
      requestedAt: created?.refundReviewRequestedAt?.toISOString() ?? null
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "REVIEW_ALREADY_SUBMITTED") {
      return NextResponse.json({ error: "درخواست بازبینی قبلاً ثبت شده است." }, { status: 409 });
    }
    console.error("TANORA refund review request failed", error);
    return NextResponse.json({ error: "ثبت درخواست بازبینی ناموفق بود." }, { status: 503 });
  }
}
