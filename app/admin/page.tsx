import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import SignOutButton from "@/components/auth/SignOutButton";
import AdminDashboard from "@/components/admin-dashboard";
import AdminProgramManager from "@/components/admin-program-manager";
import AdminProgressPhotos from "@/components/admin-progress-photos";

export const dynamic = "force-dynamic";
export const metadata = { title: "مدیریت TANORA" };

export default async function AdminPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in?redirectTo=/admin");
  const role = (session.user as typeof session.user & { role?: string }).role;
  if (role !== "admin") {
    return <main className="page"><div className="container auth-wrap">
      <span className="eyebrow">TANORA / ACCESS CONTROL</span>
      <h1>دسترسی مدیریت فعال نیست</h1>
      <p>حساب شما تأیید شده، اما هنوز نقش مدیر برای آن ثبت نشده است. برای جلوگیری از دسترسی غیرمجاز، پنل مدیریت قفل مانده است.</p>
      <div className="actions"><SignOutButton /><Link className="btn" href="/">بازگشت به سایت</Link></div>
    </div></main>;
  }

  const [requests, articles, publishedNews, products, manualOrders] = await Promise.all([
    prisma.consultationRequest.count(),
    prisma.article.count(),
    prisma.newsItem.count({ where: { status: "PUBLISHED" } }),
    prisma.product.count({ where: { isPublished: true } }),
    prisma.manualOrder.count()
  ]);

  return <main className="page"><div className="container">
    <div className="admin-head"><div><span className="eyebrow">TANORA / CONTROL ROOM</span><h1>پنل مدیریت</h1><p>مدیریت سفارش‌ها، پرداخت‌های کارت‌به‌کارت و اطلاعات حساب بانکی.</p></div><SignOutButton /></div>
    <div className="grid admin-stats">
      <article className="card"><span className="number">01</span><h3>درخواست‌های مشاوره</h3><strong>{requests}</strong></article>
      <article className="card"><span className="number">02</span><h3>مقالات</h3><strong>{articles}</strong></article>
      <article className="card"><span className="number">03</span><h3>اخبار منتشرشده</h3><strong>{publishedNews}</strong></article>
      <article className="card"><span className="number">04</span><h3>محصولات فعال</h3><strong>{products}</strong></article>
      <article className="card"><span className="number">05</span><h3>سفارش‌های دستی</h3><strong>{manualOrders}</strong></article>
    </div>
    <AdminDashboard />
    <AdminProgramManager />
    <AdminProgressPhotos />
  </div></main>;
}
