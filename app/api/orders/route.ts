import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";
import { checkIpRateLimit, normalizePhone } from "@/lib/request-protection";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(30),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guardianPhone: z.string().trim().min(8).max(30).optional().or(z.literal("")),
  guardianConsent: z.boolean().optional(),
  privacyConsent: z.literal(true),
  programName: z.string().trim().min(2).max(120),
  programKind: z.enum(["NUTRITION", "TRAINING", "COACHING", "COMBINED", "BOOK"]),
  durationMonths: z.number().int().min(1).max(12).optional().nullable(),
  message: z.string().trim().max(1200).optional().or(z.literal("")),
  email: z.string().trim().email().max(254).optional().or(z.literal(""))
});


function ageAt(birth: Date) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date()).split("-").map(Number);
  let age = today[0] - birth.getUTCFullYear();
  const month = birth.getUTCMonth() + 1, day = birth.getUTCDate();
  if (today[1] < month || (today[1] === month && today[2] < day)) age--;
  return age;
}

export async function POST(request: Request) {
  const limit = await checkIpRateLimit(request, "ORDER_CREATE_LIMITER");
  if (limit === "limited") return NextResponse.json({ error: "درخواست‌های ثبت سفارش بیش از حد مجاز است. کمی بعد دوباره تلاش کن." }, { status: 429 });
  if (limit === "unavailable") return NextResponse.json({ error: "سرویس ثبت سفارش موقتاً در دسترس نیست." }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات سفارش کامل یا معتبر نیست. رضایت حریم خصوصی را هم تأیید کن." }, { status: 400 });
  }

  const data = parsed.data;
  const phone = normalizePhone(data.phone);
  if (phone.length < 8) return NextResponse.json({ error: "شماره تماس معتبر نیست." }, { status: 400 });

  const birthDate = new Date(data.birthDate + "T00:00:00.000Z");
  if (Number.isNaN(birthDate.getTime()) || birthDate.toISOString().slice(0, 10) !== data.birthDate) {
    return NextResponse.json({ error: "تاریخ تولد معتبر نیست." }, { status: 400 });
  }
  const age = ageAt(birthDate);
  if (age < 16) return NextResponse.json({ error: "حداقل سن دریافت برنامه ۱۶ سال است." }, { status: 403 });
  const minor = age < 18;
  const guardianPhone = data.guardianPhone ? normalizePhone(data.guardianPhone) : "";
  if (minor && (guardianPhone.length < 8 || data.guardianConsent !== true)) {
    return NextResponse.json({ error: "برای افراد ۱۶ و ۱۷ ساله، شماره تماس و رضایت والد یا سرپرست الزامی است." }, { status: 403 });
  }

  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date()).replace(/-/g, "");
  const orderNumber = "TN-" + day + "-" + crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();

  try {
    const clientAccount = await getVerifiedClientAccount();
    await prisma.manualOrder.create({
      data: {
        orderNumber,
        accountUserId: clientAccount?.id ?? null,
        name: data.name,
        phone,
        birthDate,
        guardianPhone: minor ? guardianPhone : null,
        guardianConsentAt: minor ? new Date() : null,
        privacyConsentAt: new Date(),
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
