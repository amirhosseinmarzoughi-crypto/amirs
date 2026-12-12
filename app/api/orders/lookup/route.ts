import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkIpRateLimit, normalizePhone } from "@/lib/request-protection";

export const dynamic = "force-dynamic";

function normalizePhone(value: string) {
  return value.replace(/[^+\d]/g, "");
}

export async function GET(request: Request) {
  const limit = await checkIpRateLimit(request, "ORDER_LOOKUP_LIMITER");
  if (limit === "limited") return NextResponse.json({ error: "تعداد دفعات پیگیری بیش از حد مجاز است. کمی بعد دوباره تلاش کن." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس پیگیری سفارش موقتاً در دسترس نیست." }, { status: 503 });

  const url = new URL(request.url);
  const orderNumber = (url.searchParams.get("orderNumber") || "").trim().toUpperCase();
  const phone = normalizePhone(url.searchParams.get("phone") || "");
  if (!/^TN-\d{8}-[A-F0-9]{12}$/.test(orderNumber) || phone.length < 8) {
    return NextResponse.json({ error: "کد سفارش یا شماره تماس معتبر نیست." }, { status: 400 });
  }

  try {
    const order = await prisma.manualOrder.findFirst({ where: { orderNumber, phone } });
    if (!order) return NextResponse.json({ error: "سفارشی با این کد و شماره تماس پیدا نشد." }, { status: 404 });

    const canPay = ["AWAITING_PAYMENT", "PAYMENT_REPORTED"].includes(order.status);
    const settings = canPay ? await prisma.bankSettings.findUnique({ where: { id: "default" } }) : null;
    return NextResponse.json({
      order: {
        orderNumber: order.orderNumber,
        name: order.name,
        phone: order.phone,
        programName: order.programName,
        durationMonths: order.durationMonths,
        amountToman: order.amountToman?.toString() ?? null,
        status: order.status,
        trackingCode: order.trackingCode,
        approvedAt: order.approvedAt?.toISOString() ?? null,
        deliveredAt: order.deliveredAt?.toISOString() ?? null
      },
      bank: canPay && settings?.cardNumber ? {
        bankName: settings.bankName,
        cardNumber: settings.cardNumber,
        cardHolder: settings.cardHolder,
        instructions: settings.instructionsFa
      } : null
    });
  } catch (error) {
    console.error("TANORA order lookup failed", error);
    return NextResponse.json({ error: "بررسی سفارش موقتاً ممکن نیست." }, { status: 503 });
  }
}

