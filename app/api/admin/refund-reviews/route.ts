import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({
  programId: z.string().min(8).max(100),
  decision: z.enum(["APPROVED", "DECLINED"]),
  note: z.string().trim().min(5).max(1500)
});

export async function PATCH(request: Request) {
  const { data: session } = await auth.getSession();
  const admin = session?.user as ({ id: string; role?: string } | undefined);
  if (admin?.role !== "admin") return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "اطلاعات بررسی معتبر نیست." }, { status: 400 });

  try {
    const updated = await prisma.$transaction(async tx => {
      const program = await tx.clientProgram.findFirst({
        where: { id: parsed.data.programId, refundReviewStatus: "REQUESTED" },
        select: { id: true, userId: true }
      });
      if (!program) throw new Error("REVIEW_NOT_PENDING");
      const reviewedAt = new Date();
      const changed = await tx.clientProgram.updateMany({
        where: { id: program.id, refundReviewStatus: "REQUESTED" },
        data: {
          refundReviewStatus: parsed.data.decision,
          refundReviewDecision: parsed.data.note,
          refundReviewReviewedAt: reviewedAt
        }
      });
      if (changed.count !== 1) throw new Error("REVIEW_NOT_PENDING");
      const result = await tx.clientProgram.findUniqueOrThrow({
        where: { id: program.id },
        select: { id: true, refundReviewStatus: true, refundReviewReviewedAt: true }
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: parsed.data.decision === "APPROVED" ? "ADMIN_REFUND_REVIEW_APPROVED" : "ADMIN_REFUND_REVIEW_DECLINED",
          entityType: "ClientProgram",
          entityId: program.id,
          metadata: { userId: program.userId, note: parsed.data.note }
        }
      });
      return { ...result, reviewedAt };
    });
    return NextResponse.json({
      ok: true,
      status: updated.refundReviewStatus,
      reviewedAt: updated.reviewedAt.toISOString()
    });
  } catch (error) {
    if (error instanceof Error && error.message === "REVIEW_NOT_PENDING") {
      return NextResponse.json({ error: "درخواست بازبینی در انتظار بررسی پیدا نشد." }, { status: 404 });
    }
    console.error("TANORA admin refund review failed", error);
    return NextResponse.json({ error: "ثبت نتیجه بررسی ناموفق بود." }, { status: 503 });
  }
}
