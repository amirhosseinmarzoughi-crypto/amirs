import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(30),
  programName: z.string().trim().min(2).max(120),
  programKind: z.enum(["NUTRITION", "TRAINING", "COACHING", "COMBINED"]),
  durationMonths: z.number().int().min(1).max(12).optional().nullable(),
  message: z.string().trim().max(1200).optional().or(z.literal("")),
  email: z.string().trim().email().max(254).optional().or(z.literal(""))
});

function normalizePhone(value: string) {
  return value.replace(/[^+\d]/g, "");
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات سفارش کامل یا معتبر نیست." }, { status: 400 });
  }

  const data = parsed.data;
  const phone = normalizePhone(data.phone);
  if (phone.length < 8) return NextResponse.json({ error: "شماره تماس معتبر نیست." }, { status: 400 });

  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date()).replace(/-/g, "");
  const orderNumber = `TN-${day}-${crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;

  try {
    await prisma.manualOrder.create({
      data: {
        orderNumber,
        name: data.name,
        phone,
        email: data.email || null,
        programName: data.programName,
        programKind: data.programKind,
        durationMonths: data.durationMonths ?? null,
        message: data.message || null
      }
    });
    return NextResponse.json({ ok: true, orderNumber, status: "REQUESTED" }, { status: 201 });
  } catch (error) {
    console.error("TANORA order creation failed", error);
    return NextResponse.json({ error: "ثبت سفارش موقتاً ممکن نیست. کمی بعد دوباره تلاش کن." }, { status: 503 });
  }
}
