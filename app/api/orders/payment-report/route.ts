import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkIpRateLimit, normalizePhone } from "@/lib/request-protection";

export const dynamic = "force-dynamic";

const schema = z.object({
  orderNumber: z.string().trim().toUpperCase().regex(/^TN-\d{8}-[A-F0-9]{12}$/),
  phone: z.string().trim().min(8).max(30),
  payerName: z.string().trim().min(2).max(100),
  trackingCode: z.string().trim().min(4).max(100)
});

function normalizePhone(value: string) {
  return value.replace(/[^+\d]/g, "");
}

export async function POST(request: Request) {
  const limit = await checkIpRateLimit(request, "PAYMENT_REPORT_LIMITER");
  if (limit === "limited") return NextResponse.json({ error: "تعداد دفعات اعلام واریز بیش از حد مجاز است. کمی بعد دوباره تلاش کن." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس اعلام واریز موقتاً در دسترس نیست." }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "نام پرداخت‌کننده و کد پیگیری را کامل وارد کن." }, { status: 400 });

  const data = parsed.data;
  try {
    const order = await prisma.manualOrder.findFirst({
      where: { orderNumber: data.orderNumber, phone: normalizePhone(data.phone) }
    });
    if (!order) return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
    if (order.status !== "AWAITING_PAYMENT") {
      return NextResponse.json({ error: "این سفارش در وضعیت اعلام واریز نیست." }, { status: 409 });
    }
    await prisma.manualOrder.update({
      where: { id: order.id },
      data: { status: "PAYMENT_REPORTED", payerName: data.payerName, trackingCode: data.trackingCode, paidAt: new Date() }
    });
    return NextResponse.json({ ok: true, status: "PAYMENT_REPORTED" });
  } catch (error) {
    console.error("TANORA payment report failed", error);
    return NextResponse.json({ error: "ثبت اعلام واریز ناموفق بود. دوباره تلاش کن." }, { status: 503 });
  }
}
