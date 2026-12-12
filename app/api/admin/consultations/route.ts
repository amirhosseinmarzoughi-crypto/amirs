import { NextResponse } from "next/server";
import { z } from "zod";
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

  try {
    const requests = await prisma.consultationRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 100
    });
    return NextResponse.json({
      requests: requests.map(item => ({
        id: item.id,
        name: item.name,
        phone: item.phone,
        birthDate: item.birthDate.toISOString(),
        guardianPhone: item.guardianPhone,
        goal: item.goal,
        dietaryNotes: item.dietaryNotes,
        message: item.message,
        contactChannel: item.contactChannel,
        contactHandle: item.contactHandle,
        language: item.language,
        status: item.status,
        createdAt: item.createdAt.toISOString()
      }))
    });
  } catch (error) {
    console.error("TANORA admin consultation fetch failed", error);
    return NextResponse.json({ error: "بارگذاری درخواست‌های مشاوره ناموفق بود." }, { status: 503 });
  }
}

const schema = z.object({
  id: z.string().min(8).max(100),
  status: z.enum(["IN_REVIEW", "CONTACTED", "CLOSED"])
});

export async function PATCH(request: Request) {
  const user = await adminSession();
  if (!user) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "درخواست مدیریت معتبر نیست." }, { status: 400 });

  try {
    const current = await prisma.consultationRequest.findUnique({ where: { id: parsed.data.id } });
    if (!current) return NextResponse.json({ error: "درخواست مشاوره پیدا نشد." }, { status: 404 });
    if (current.status === "CLOSED") return NextResponse.json({ error: "درخواست بسته‌شده قابل تغییر نیست." }, { status: 409 });
    if (current.status === parsed.data.status) return NextResponse.json({ ok: true, status: current.status });
    const allowed: Record<string, string[]> = {
      NEW: ["IN_REVIEW", "CONTACTED", "CLOSED"],
      IN_REVIEW: ["CONTACTED", "CLOSED"],
      CONTACTED: ["CLOSED"]
    };
    if (!allowed[current.status]?.includes(parsed.data.status)) {
      return NextResponse.json({ error: "تغییر وضعیت در این مرحله مجاز نیست." }, { status: 409 });
    }

    const [updated] = await prisma.$transaction([
      prisma.consultationRequest.update({
        where: { id: current.id },
        data: { status: parsed.data.status }
      }),
      prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: "CONSULTATION_STATUS_CHANGED",
          entityType: "ConsultationRequest",
          entityId: current.id,
          metadata: { statusBefore: current.status, statusAfter: parsed.data.status }
        }
      })
    ]);
    return NextResponse.json({ ok: true, status: updated.status });
  } catch (error) {
    console.error("TANORA admin consultation update failed", error);
    return NextResponse.json({ error: "تغییر وضعیت درخواست مشاوره انجام نشد." }, { status: 503 });
  }
}
