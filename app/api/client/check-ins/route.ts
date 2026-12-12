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
  trainingNotes: z.string().trim().max(2000).optional(),
  nutritionNotes: z.string().trim().max(2000).optional()
}).superRefine((data, ctx) => {
  if (
    data.weightKg === undefined &&
    data.waistCm === undefined &&
    data.adherence === undefined &&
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
    trainingNotes: item.trainingNotes,
    nutritionNotes: item.nutritionNotes
  };
}

export async function GET() {
  const account = await clientAccount();
  if (!account) return NextResponse.json({ error: "برای مشاهده گزارش‌ها وارد حساب تأییدشده شو." }, { status: 401 });

  try {
    const programs = await prisma.clientProgram.findMany({
      where: { userId: account.id, status: { in: ["ACTIVE", "PAUSED"] } },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        kind: true,
        durationMonths: true,
        status: true,
        checkIns: { orderBy: { checkInDate: "desc" }, take: 8 }
      }
    });
    return NextResponse.json({
      programs: programs.map(program => ({
        id: program.id,
        kind: program.kind,
        durationMonths: program.durationMonths,
        status: program.status,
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
      select: { id: true }
    });
    if (!program) return NextResponse.json({ error: "برنامه فعال یا متوقف‌شده‌ای برای این حساب پیدا نشد." }, { status: 404 });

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
