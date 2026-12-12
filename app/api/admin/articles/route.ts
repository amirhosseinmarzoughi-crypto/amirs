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

const categories = [
  "NUTRITION", "TRAINING", "ANATOMY", "INJURY_PREVENTION",
  "PHYSIOLOGY", "SPORTS_NEWS", "RESEARCH"
] as const;

const referenceSchema = z.string().trim().url().refine(value => {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}, "References must use HTTPS.");

const articleFields = {
  slug: z.string().trim().min(3).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  titleFa: z.string().trim().min(5).max(180),
  titleEn: z.string().trim().max(180).optional().or(z.literal("")),
  summaryFa: z.string().trim().min(30).max(600),
  summaryEn: z.string().trim().max(600).optional().or(z.literal("")),
  bodyFa: z.string().trim().min(100).max(30000),
  bodyEn: z.string().trim().max(30000).optional().or(z.literal("")),
  category: z.enum(categories),
  references: z.array(referenceSchema).min(1).max(20)
};

const createSchema = z.object(articleFields);
const updateSchema = z.object({ id: z.string().min(8).max(100), ...articleFields });
const statusSchema = z.object({
  id: z.string().min(8).max(100),
  status: z.enum(["PUBLISHED", "ARCHIVED"])
});

function isUniqueError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function GET() {
  if (!(await adminSession())) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  try {
    const articles = await prisma.article.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: {
        id: true, slug: true, titleFa: true, titleEn: true, summaryFa: true,
        summaryEn: true, bodyFa: true, bodyEn: true, category: true,
        references: true, status: true, createdAt: true, updatedAt: true,
        publishedAt: true
      }
    });
    return NextResponse.json({ articles });
  } catch (error) {
    console.error("TANORA admin article fetch failed", error);
    return NextResponse.json({ error: "بارگذاری مقاله‌ها ناموفق بود." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await adminSession();
  if (!user) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "اطلاعات مقاله یا منابع آن معتبر نیست." }, { status: 400 });

  try {
    const data = parsed.data;
    const [article] = await prisma.$transaction([
      prisma.article.create({
        data: {
          ...data,
          titleEn: data.titleEn || null,
          summaryEn: data.summaryEn || null,
          bodyEn: data.bodyEn || null,
          status: "DRAFT"
        }
      }),
      prisma.auditLog.create({
        data: {
          actorId: user.id, action: "ARTICLE_CREATED",
          entityType: "Article", metadata: { slug: data.slug, status: "DRAFT" }
        }
      })
    ]);
    return NextResponse.json({ ok: true, article }, { status: 201 });
  } catch (error) {
    if (isUniqueError(error)) return NextResponse.json({ error: "این نشانی مقاله قبلاً استفاده شده است." }, { status: 409 });
    console.error("TANORA admin article create failed", error);
    return NextResponse.json({ error: "ذخیره پیش‌نویس مقاله ناموفق بود." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const user = await adminSession();
  if (!user) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "اطلاعات مقاله یا منابع آن معتبر نیست." }, { status: 400 });

  try {
    const { id, ...data } = parsed.data;
    const current = await prisma.article.findUnique({ where: { id }, select: { id: true, slug: true, status: true } });
    if (!current) return NextResponse.json({ error: "مقاله پیدا نشد." }, { status: 404 });
    const [article] = await prisma.$transaction([
      prisma.article.update({
        where: { id },
        data: {
          ...data,
          titleEn: data.titleEn || null,
          summaryEn: data.summaryEn || null,
          bodyEn: data.bodyEn || null,
          status: "DRAFT",
          publishedAt: null,
          reviewedAt: null,
          reviewedById: null
        }
      }),
      prisma.auditLog.create({
        data: {
          actorId: user.id, action: "ARTICLE_UPDATED",
          entityType: "Article", entityId: id,
          metadata: { slugBefore: current.slug, slugAfter: data.slug, statusBefore: current.status, statusAfter: "DRAFT" }
        }
      })
    ]);
    return NextResponse.json({ ok: true, article });
  } catch (error) {
    if (isUniqueError(error)) return NextResponse.json({ error: "این نشانی مقاله قبلاً استفاده شده است." }, { status: 409 });
    console.error("TANORA admin article update failed", error);
    return NextResponse.json({ error: "به‌روزرسانی مقاله ناموفق بود." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const user = await adminSession();
  if (!user) return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 403 });
  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "وضعیت مقاله معتبر نیست." }, { status: 400 });

  try {
    const current = await prisma.article.findUnique({ where: { id: parsed.data.id }, select: { id: true, slug: true, status: true, references: true } });
    if (!current) return NextResponse.json({ error: "مقاله پیدا نشد." }, { status: 404 });
    if (parsed.data.status === "PUBLISHED" && (!Array.isArray(current.references) || current.references.length === 0)) {
      return NextResponse.json({ error: "برای انتشار مقاله، دست‌کم یک منبع HTTPS معتبر لازم است." }, { status: 409 });
    }
    const [article] = await prisma.$transaction([
      prisma.article.update({
        where: { id: current.id },
        data: parsed.data.status === "PUBLISHED"
          ? { status: "PUBLISHED", publishedAt: new Date(), reviewedAt: new Date() }
          : { status: "ARCHIVED" }
      }),
      prisma.auditLog.create({
        data: {
          actorId: user.id, action: parsed.data.status === "PUBLISHED" ? "ARTICLE_PUBLISHED" : "ARTICLE_ARCHIVED",
          entityType: "Article", entityId: current.id,
          metadata: { slug: current.slug, statusBefore: current.status, statusAfter: parsed.data.status }
        }
      })
    ]);
    return NextResponse.json({ ok: true, status: article.status });
  } catch (error) {
    console.error("TANORA admin article status update failed", error);
    return NextResponse.json({ error: "تغییر وضعیت مقاله ناموفق بود." }, { status: 503 });
  }
}
