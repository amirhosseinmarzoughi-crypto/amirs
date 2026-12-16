import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function adminSession() {
  const { data: session } = await auth.getSession();
  const user = session?.user as ({ id: string; role?: string } | undefined);
  return user?.role === "admin" ? user : null;
}

const metricSchema = z.object({
  key: z.string().regex(/^metric_[1-5]$/),
  label: z.string().trim().min(2).max(80),
  unit: z.string().trim().min(1).max(30),
  baselineValue: z.number().finite().min(-1000000).max(1000000),
  targetValue: z.number().finite().min(-1000000).max(1000000),
  direction: z.enum(["INCREASE", "DECREASE"])
});

const createSchema = z.object({
  userId: z.string().min(8).max(100),
  kind: z.enum(["NUTRITION", "TRAINING", "COACHING", "COMBINED"]),
  durationMonths: z.number().int().min(1).max(12),
  startsAt: z.string().optional().or(z.literal("")),
  endsAt: z.string().optional().or(z.literal("")),
  nutritionText: z.string().trim().max(20000).optional().or(z.literal("")),
  trainingText: z.string().trim().max(20000).optional().or(z.literal("")),
  coachNotes: z.string().trim().max(5000).optional().or(z.literal("")),
  outcomeMetrics: z.array(metricSchema).min(1).max(5),
  measurementMethod: z.string().trim().min(10).max(2000),
  reviewPeriodDays: z.number().int().min(7).max(366),
  minimumAdherencePercent: z.number().int().min(1).max(100)
}).superRefine((data, ctx) => {
  if (!data.nutritionText && !data.trainingText && !data.coachNotes) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "حداقل یک بخش برنامه یا یادداشت مربی لازم است." });
  }
  if (data.startsAt && Number.isNaN(new Date(data.startsAt).getTime())) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["startsAt"], message: "تاریخ شروع معتبر نیست." });
  }
  if (data.endsAt && Number.isNaN(new Date(data.endsAt).getTime())) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endsAt"], message: "تاریخ پایان معتبر نیست." });
  }
  if (data.startsAt && data.endsAt && new Date(data.endsAt) < new Date(data.startsAt)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endsAt"], message: "تاریخ پایان نباید قبل از شروع باشد." });
  }
  const keys = data.outcomeMetrics.map(metric => metric.key);
  if (new Set(keys).size !== keys.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["outcomeMetrics"], message: "شناسه شاخص‌ها باید یکتا باشد." });
  }
  data.outcomeMetrics.forEach((metric, index) => {
    const targetIsValid = metric.direction === "INCREASE"
      ? metric.targetValue > metric.baselineValue
      : metric.targetValue < metric.baselineValue;
    if (!targetIsValid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["outcomeMetrics", index, "targetValue"],
        message: metric.direction === "INCREASE"
          ? "هدف شاخص افزایشی باید از مقدار مبنا بیشتر باشد."
          : "هدف شاخص کاهشی باید از مقدار مبنا کمتر باشد."
      });
    }
  });
});

const statusSchema = z.object({
  id: z.string().min(8).max(100),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "CANCELLED"])
});

export async function GET() {
  if (!(await adminSession())) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  try {
    const [clients, programs, checkIns] = await Promise.all([
      prisma.user.findMany({
        where: { authUserId: { not: null }, role: "CLIENT" },
        orderBy: { createdAt: "desc" },
        take: 250,
        select: { id: true, email: true, fullName: true, phone: true, createdAt: true }
      }),
      prisma.clientProgram.findMany({
        orderBy: { updatedAt: "desc" },
        take: 100,
        include: {
          user: { select: { id: true, email: true, fullName: true } },
          checkIns: {
            orderBy: { checkInDate: "desc" },
            take: 1,
            select: { checkInDate: true, adherence: true, metricValues: true }
          }
        }
      }),
      prisma.checkIn.findMany({
        orderBy: { checkInDate: "desc" },
        take: 50,
        include: {
          user: { select: { email: true, fullName: true } },
          program: { select: { kind: true, durationMonths: true } }
        }
      })
    ]);
    return NextResponse.json({
      clients,
      programs: programs.map(p => ({
        id: p.id,
        userId: p.userId,
        email: p.user.email,
        fullName: p.user.fullName,
        kind: p.kind,
        status: p.status,
        durationMonths: p.durationMonths,
        startsAt: p.startsAt?.toISOString() ?? null,
        endsAt: p.endsAt?.toISOString() ?? null,
        createdAt: p.createdAt.toISOString(),
        outcomeMetrics: p.outcomeMetrics,
        measurementMethod: p.measurementMethod,
        reviewPeriodDays: p.reviewPeriodDays,
        minimumAdherencePercent: p.minimumAdherencePercent,
        agreementAcceptedAt: p.agreementAcceptedAt?.toISOString() ?? null,
        refundReviewStatus: p.refundReviewStatus,
        refundReviewReason: p.refundReviewReason,
        refundReviewDecision: p.refundReviewDecision,
        refundReviewRequestedAt: p.refundReviewRequestedAt?.toISOString() ?? null,
        refundReviewReviewedAt: p.refundReviewReviewedAt?.toISOString() ?? null,
        latestCheckIn: p.checkIns[0] ? {
          checkInDate: p.checkIns[0].checkInDate.toISOString(),
          adherence: p.checkIns[0].adherence,
          metricValues: p.checkIns[0].metricValues
        } : null
      })),
      checkIns: checkIns.map(item => ({
        id: item.id,
        checkInDate: item.checkInDate.toISOString(),
        email: item.user.email,
        fullName: item.user.fullName,
        kind: item.program.kind,
        durationMonths: item.program.durationMonths,
        weightKg: item.weightKg ? Number(item.weightKg.toString()) : null,
        waistCm: item.waistCm ? Number(item.waistCm.toString()) : null,
        adherence: item.adherence,
        metricValues: item.metricValues,
        trainingNotes: item.trainingNotes,
        nutritionNotes: item.nutritionNotes
      }))
    });
  } catch (error) {
    console.error("TANORA admin program fetch failed", error);
    return NextResponse.json({ error: "بارگذاری مشتریان و برنامه‌ها ناموفق بود." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const admin = await adminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({
      error: parsed.error.issues[0]?.message || "اطلاعات برنامه یا توافق نتیجه کامل نیست."
    }, { status: 400 });
  }

  const data = parsed.data;
  try {
    const client = await prisma.user.findFirst({
      where: { id: data.userId, authUserId: { not: null }, role: "CLIENT" },
      select: { id: true }
    });
    if (!client) return NextResponse.json({ error: "حساب مشتری پیدا نشد. مشتری باید ابتدا با ایمیل تأییدشده وارد سایت شود." }, { status: 404 });

    const program = await prisma.clientProgram.create({
      data: {
        userId: client.id,
        kind: data.kind,
        durationMonths: data.durationMonths,
        status: "DRAFT",
        startsAt: data.startsAt ? new Date(data.startsAt + "T00:00:00.000Z") : null,
        endsAt: data.endsAt ? new Date(data.endsAt + "T00:00:00.000Z") : null,
        nutritionPlan: data.nutritionText ? { content: data.nutritionText } : Prisma.JsonNull,
        trainingPlan: data.trainingText ? { content: data.trainingText } : Prisma.JsonNull,
        coachNotes: data.coachNotes || null,
        outcomeMetrics: data.outcomeMetrics as Prisma.InputJsonValue,
        measurementMethod: data.measurementMethod,
        reviewPeriodDays: data.reviewPeriodDays,
        minimumAdherencePercent: data.minimumAdherencePercent
      }
    });
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "CLIENT_PROGRAM_CREATED_WITH_OUTCOME_AGREEMENT",
        entityType: "ClientProgram",
        entityId: program.id,
        metadata: {
          userId: client.id,
          kind: data.kind,
          reviewPeriodDays: data.reviewPeriodDays,
          minimumAdherencePercent: data.minimumAdherencePercent,
          outcomeMetrics: data.outcomeMetrics
        }
      }
    });
    return NextResponse.json({ ok: true, id: program.id, status: program.status }, { status: 201 });
  } catch (error) {
    console.error("TANORA admin program create failed", error);
    return NextResponse.json({ error: "ساخت برنامه مشتری ناموفق بود." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const admin = await adminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "وضعیت برنامه معتبر نیست." }, { status: 400 });

  try {
    const current = await prisma.clientProgram.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, userId: true, status: true, agreementAcceptedAt: true }
    });
    if (!current) return NextResponse.json({ error: "برنامه پیدا نشد." }, { status: 404 });
    if (parsed.data.status === "ACTIVE" && !current.agreementAcceptedAt) {
      return NextResponse.json({ error: "فعال‌سازی فقط پس از مشاهده و پذیرش توافق توسط مشتری ممکن است." }, { status: 409 });
    }
    if (current.status === "DRAFT" && parsed.data.status !== "CANCELLED") {
      return NextResponse.json({ error: "این پیش‌نویس تا زمان پذیرش توافق توسط مشتری فعال نمی‌شود." }, { status: 409 });
    }
    const [updated] = await prisma.$transaction([
      prisma.clientProgram.update({ where: { id: current.id }, data: { status: parsed.data.status } }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "CLIENT_PROGRAM_STATUS_CHANGED",
          entityType: "ClientProgram",
          entityId: current.id,
          metadata: { userId: current.userId, statusBefore: current.status, statusAfter: parsed.data.status }
        }
      })
    ]);
    return NextResponse.json({ ok: true, status: updated.status });
  } catch (error) {
    console.error("TANORA admin program update failed", error);
    return NextResponse.json({ error: "تغییر وضعیت برنامه ناموفق بود." }, { status: 503 });
  }
}
