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

const createSchema = z.object({
  userId: z.string().min(8).max(100),
  kind: z.enum(["NUTRITION", "TRAINING", "COACHING", "COMBINED"]),
  durationMonths: z.number().int().min(1).max(12),
  status: z.enum(["DRAFT", "ACTIVE"]),
  startsAt: z.string().optional().or(z.literal("")),
  endsAt: z.string().optional().or(z.literal("")),
  nutritionText: z.string().trim().max(20000).optional().or(z.literal("")),
  trainingText: z.string().trim().max(20000).optional().or(z.literal("")),
  coachNotes: z.string().trim().max(5000).optional().or(z.literal(""))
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
        include: { user: { select: { id: true, email: true, fullName: true } } }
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
    return NextResponse.json({ clients, programs: programs.map(p => ({
      id: p.id, userId: p.userId, email: p.user.email, fullName: p.user.fullName,
      kind: p.kind, status: p.status, durationMonths: p.durationMonths,
      startsAt: p.startsAt?.toISOString() ?? null, endsAt: p.endsAt?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString()
    })), checkIns: checkIns.map(item => ({
      id: item.id, checkInDate: item.checkInDate.toISOString(),
      email: item.user.email, fullName: item.user.fullName,
      kind: item.program.kind, durationMonths: item.program.durationMonths,
      weightKg: item.weightKg ? Number(item.weightKg.toString()) : null,
      waistCm: item.waistCm ? Number(item.waistCm.toString()) : null,
      adherence: item.adherence, trainingNotes: item.trainingNotes, nutritionNotes: item.nutritionNotes
    })) });
  } catch (error) {
    console.error("TANORA admin program fetch failed", error);
    return NextResponse.json({ error: "بارگذاری مشتریان و برنامه‌ها ناموفق بود." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const admin = await adminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "اطلاعات برنامه کامل یا معتبر نیست." }, { status: 400 });

  const data = parsed.data;
  try {
    const client = await prisma.user.findFirst({
      where: { id: data.userId, authUserId: { not: null }, role: "CLIENT" },
      select: { id: true }
    });
    if (!client) return NextResponse.json({ error: "حساب مشتری پیدا نشد. مشتری باید ابتدا با ایمیل تأییدشده وارد سایت شود." }, { status: 404 });

    const [program] = await prisma.$transaction([
      prisma.clientProgram.create({
        data: {
          userId: client.id,
          kind: data.kind,
          durationMonths: data.durationMonths,
          status: data.status,
          startsAt: data.startsAt ? new Date(data.startsAt + "T00:00:00.000Z") : null,
          endsAt: data.endsAt ? new Date(data.endsAt + "T00:00:00.000Z") : null,
          nutritionPlan: data.nutritionText ? { content: data.nutritionText } : Prisma.JsonNull,
          trainingPlan: data.trainingText ? { content: data.trainingText } : Prisma.JsonNull,
          coachNotes: data.coachNotes || null
        }
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id, action: "CLIENT_PROGRAM_CREATED",
          entityType: "ClientProgram",
          metadata: { userId: client.id, kind: data.kind, status: data.status }
        }
      })
    ]);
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
    const current = await prisma.clientProgram.findUnique({ where: { id: parsed.data.id }, select: { id: true, userId: true, status: true } });
    if (!current) return NextResponse.json({ error: "برنامه پیدا نشد." }, { status: 404 });
    const [updated] = await prisma.$transaction([
      prisma.clientProgram.update({ where: { id: current.id }, data: { status: parsed.data.status } }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id, action: "CLIENT_PROGRAM_STATUS_CHANGED",
          entityType: "ClientProgram", entityId: current.id,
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
