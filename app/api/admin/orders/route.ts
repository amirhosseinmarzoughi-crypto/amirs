import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function adminSession() {
  const { data: session } = await auth.getSession();
  const user = session?.user as ({ id: string; role?: string } | undefined);
  return user?.role === "admin" ? user : null;
}

export async function GET() {
  const user = await adminSession();
  if (!user) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const orders = await prisma.manualOrder.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return NextResponse.json({
    orders: orders.map(order => ({ ...order, amountToman: order.amountToman?.toString() ?? null })),
    count: orders.length
  });
}

const schema = z.object({
  id: z.string().min(8),
  action: z.enum(["SET_AMOUNT", "APPROVE", "REJECT", "DELIVER"]),
  amountToman: z.string().regex(/^[1-9]\d{0,14}$/).optional(),
  adminNote: z.string().trim().max(1000).optional().or(z.literal(""))
});

export async function PATCH(request: Request) {
  const user = await adminSession();
  if (!user) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "درخواست مدیریت معتبر نیست." }, { status: 400 });

  const data = parsed.data;
  const order = await prisma.manualOrder.findUnique({ where: { id: data.id } });
  if (!order) return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });

  let update: Prisma.ManualOrderUpdateInput = {};
  if (data.action === "SET_AMOUNT") {
    if (!["REQUESTED", "AWAITING_PAYMENT"].includes(order.status)) {
      return NextResponse.json({ error: "برای این سفارش در وضعیت فعلی نمی‌توان مبلغ تعیین کرد." }, { status: 409 });
    }
    if (!data.amountToman) return NextResponse.json({ error: "مبلغ را به تومان وارد کن." }, { status: 400 });
    update = { amountToman: BigInt(data.amountToman), status: "AWAITING_PAYMENT", adminNote: data.adminNote || null };
  } else if (data.action === "APPROVE") {
    if (order.status !== "PAYMENT_REPORTED") return NextResponse.json({ error: "ابتدا باید مشتری واریز را اعلام کند." }, { status: 409 });
    update = { status: "PAID", approvedAt: new Date(), adminNote: data.adminNote || null };
  } else if (data.action === "REJECT") {
    if (order.status !== "PAYMENT_REPORTED") return NextResponse.json({ error: "این سفارش اعلام واریزِ در انتظار بررسی ندارد." }, { status: 409 });
    update = { status: "AWAITING_PAYMENT", payerName: null, trackingCode: null, paidAt: null, adminNote: data.adminNote || "واریز نیازمند بررسی مجدد است." };
  } else if (data.action === "DELIVER") {
    if (order.status !== "PAID") return NextResponse.json({ error: "فقط سفارش پرداخت‌شده قابل تکمیل است." }, { status: 409 });
    update = { status: "COMPLETED", deliveredAt: new Date(), adminNote: data.adminNote || null };
  }

  const updated = await prisma.manualOrder.update({ where: { id: order.id }, data: update });
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: data.action,
      entityType: "ManualOrder",
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, statusBefore: order.status, statusAfter: updated.status }
    }
  });
  return NextResponse.json({ ok: true, order: { ...updated, amountToman: updated.amountToman?.toString() ?? null } });
}
