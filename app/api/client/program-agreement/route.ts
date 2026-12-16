import { NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({ programId: z.string().min(8).max(100) });

export async function POST(request: Request) {
  const account = await getVerifiedClientAccount();
  if (!account) return NextResponse.json({ error: "برای پذیرش توافق، ابتدا وارد حساب تأییدشده خود شو." }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "شناسه برنامه معتبر نیست." }, { status: 400 });

  try {
    const program = await prisma.clientProgram.findFirst({
      where: { id: parsed.data.programId, userId: account.id },
      select: {
        id: true, userId: true, status: true, durationMonths: true, startsAt: true, endsAt: true,
        outcomeMetrics: true, measurementMethod: true, reviewPeriodDays: true,
        minimumAdherencePercent: true, agreementAcceptedAt: true
      }
    });
    if (!program) return NextResponse.json({ error: "برنامه پیدا نشد." }, { status: 404 });
    if (program.status !== "DRAFT" || program.agreementAcceptedAt) {
      return NextResponse.json({ error: "این توافق قبلاً تعیین تکلیف شده یا دیگر قابل پذیرش نیست." }, { status: 409 });
    }

    const metrics = Array.isArray(program.outcomeMetrics) ? program.outcomeMetrics : [];
    if (
      metrics.length < 1 ||
      !program.measurementMethod ||
      !program.reviewPeriodDays ||
      !program.minimumAdherencePercent
    ) {
      return NextResponse.json({ error: "توافق نتیجه هنوز کامل نشده است. با پشتیبانی TANORA تماس بگیر." }, { status: 409 });
    }

    const acceptedAt = new Date();
    const startsAt = program.startsAt && program.startsAt > acceptedAt ? program.startsAt : acceptedAt;
    let endsAt = program.endsAt;
    if (!endsAt || endsAt <= startsAt) {
      endsAt = new Date(startsAt);
      endsAt.setUTCMonth(endsAt.getUTCMonth() + program.durationMonths);
    }

    const result = await prisma.$transaction(async tx => {
      const changed = await tx.clientProgram.updateMany({
        where: { id: program.id, userId: account.id, status: "DRAFT", agreementAcceptedAt: null },
        data: { status: "ACTIVE", agreementAcceptedAt: acceptedAt, startsAt, endsAt }
      });
      if (changed.count !== 1) throw new Error("AGREEMENT_ALREADY_PROCESSED");
      await tx.auditLog.create({
        data: {
          actorId: account.id,
          action: "CLIENT_OUTCOME_AGREEMENT_ACCEPTED",
          entityType: "ClientProgram",
          entityId: program.id,
          metadata: {
            reviewPeriodDays: program.reviewPeriodDays,
            minimumAdherencePercent: program.minimumAdherencePercent,
            acceptedAt: acceptedAt.toISOString(),
            startsAt: startsAt.toISOString()
          }
        }
      });
      return tx.clientProgram.findUnique({ where: { id: program.id }, select: { status: true, startsAt: true, endsAt: true } });
    });

    return NextResponse.json({
      ok: true,
      status: result?.status,
      startsAt: result?.startsAt?.toISOString() ?? null,
      endsAt: result?.endsAt?.toISOString() ?? null
    });
  } catch (error) {
    if (error instanceof Error && error.message === "AGREEMENT_ALREADY_PROCESSED") {
      return NextResponse.json({ error: "توافق در همین فاصله توسط درخواست دیگری ثبت شده است." }, { status: 409 });
    }
    console.error("TANORA agreement acceptance failed", error);
    return NextResponse.json({ error: "ثبت پذیرش توافق ناموفق بود." }, { status: 503 });
  }
}
