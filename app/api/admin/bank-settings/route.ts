import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function isAdmin() {
  const { data: session } = await auth.getSession();
  const user = session?.user as ({ role?: string } | undefined);
  return user?.role === "admin";
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const settings = await prisma.bankSettings.findUnique({ where: { id: "default" } });
  return NextResponse.json({ settings });
}

const schema = z.object({
  bankName: z.string().trim().max(80).optional().or(z.literal("")),
  cardNumber: z.string().trim().optional().or(z.literal("")),
  cardHolder: z.string().trim().max(100).optional().or(z.literal("")),
  instructionsFa: z.string().trim().max(500).optional().or(z.literal("")),
  instructionsEn: z.string().trim().max(500).optional().or(z.literal(""))
});

export async function PUT(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "اطلاعات حساب بانکی معتبر نیست." }, { status: 400 });

  const data = parsed.data;
  const toAsciiDigits = (value: string) =>
    value.replace(/[۰-۹٠-٩]/g, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x06f0 && code <= 0x06f9 ? code - 0x06f0 : code - 0x0660);
    });
  const cardNumber = toAsciiDigits(data.cardNumber || "").replace(/[\s\-‐‑‒–—\u200B-\u200D\uFEFF]/g, "");
  if (cardNumber && !/^\d{16}$/.test(cardNumber)) {
    return NextResponse.json({ error: "شماره کارت باید دقیقاً ۱۶ رقم باشد." }, { status: 400 });
  }
  if (cardNumber && !(data.cardHolder || "").trim()) {
    return NextResponse.json({ error: "نام صاحب کارت را هم وارد کن." }, { status: 400 });
  }
  const settings = await prisma.bankSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      bankName: data.bankName || null,
      cardNumber: cardNumber || null,
      cardHolder: data.cardHolder || null,
      instructionsFa: data.instructionsFa || null,
      instructionsEn: data.instructionsEn || null
    },
    update: {
      bankName: data.bankName || null,
      cardNumber: cardNumber || null,
      cardHolder: data.cardHolder || null,
      instructionsFa: data.instructionsFa || null,
      instructionsEn: data.instructionsEn || null
    }
  });
  return NextResponse.json({ ok: true, settings });
}
