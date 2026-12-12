import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";
import { checkIpRateLimit, normalizePhone } from "@/lib/request-protection";

export const dynamic = "force-dynamic";

const schema = z.object({
  orderNumber: z.string().trim().toUpperCase().regex(/^TN-\d{8}-[A-F0-9]{12}$/),
  phone: z.string().trim().min(8).max(30)
});

export async function POST(request: Request) {
  const limit = await checkIpRateLimit(request, "ORDER_LOOKUP_LIMITER");
  if (limit === "limited") return NextResponse.json({ error: "تعداد دفعات اتصال سفارش بیش از حد مجاز است. کمی بعد دوباره تلاش کن." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس اتصال سفارش موقتاً در دسترس نیست." }, { status: 503 });

  const account = await getVerifiedClientAccount();
  if (!account) return NextResponse.json({ error: "برای اتصال سفارش، ابتدا با ایمیل تأییدشده وارد حساب مشتری شو." }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "کد سفارش یا شماره تماس معتبر نیست." }, { status: 400 });

  const { orderNumber } = parsed.data;
  const phone = normalizePhone(parsed.data.phone);
  if (phone.length < 8) return NextResponse.json({ error: "شماره تماس معتبر نیست." }, { status: 400 });

  try {
    const order = await prisma.manualOrder.findFirst({ where: { orderNumber, phone } });
    if (!order) return NextResponse.json({ error: "سفارشی با این کد و شماره تماس پیدا نشد." }, { status: 404 });
    if (order.accountUserId && order.accountUserId !== account.id) {
      return NextResponse.json({ error: "این سفارش قبلاً به حساب دیگری متصل شده است." }, { status: 409 });
    }
    if (order.accountUserId === account.id) return NextResponse.json({ ok: true, alreadyLinked: true });

    await prisma.$transaction([
      prisma.manualOrder.update({
        where: { id: order.id },
        data: { accountUserId: account.id }
      }),
      prisma.auditLog.create({
        data: {
          actorId: account.id,
          action: "MANUAL_ORDER_CLAIMED",
          entityType: "ManualOrder",
          entityId: order.id,
          metadata: { orderNumber: order.orderNumber }
        }
      })
    ]);
    return NextResponse.json({ ok: true, alreadyLinked: false });
  } catch (error) {
    console.error("TANORA client order claim failed", error);
    return NextResponse.json({ error: "اتصال سفارش به حساب ناموفق بود. دوباره تلاش کن." }, { status: 503 });
  }
}
