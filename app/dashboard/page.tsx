import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import SignOutButton from "@/components/auth/SignOutButton";
import ClaimOrderForm from "@/components/claim-order-form";
import ClientCheckIn from "@/components/client-check-in";
import ClientProgressPhotos from "@/components/client-progress-photos";
import { getVerifiedClientAccount } from "@/lib/auth/client-account";

export const dynamic = "force-dynamic";
export const metadata = { title: "حساب مشتری" };

const programKindFa: Record<string, string> = {
  NUTRITION: "برنامه غذایی",
  TRAINING: "برنامه تمرینی",
  COACHING: "مربیگری اختصاصی",
  COMBINED: "برنامه ترکیبی"
};
const programStatusFa: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  PAUSED: "متوقف",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغوشده"
};
const orderStatusFa: Record<string, string> = {
  REQUESTED: "در انتظار بررسی",
  AWAITING_PAYMENT: "در انتظار واریز",
  PAYMENT_REPORTED: "اعلام واریز؛ در انتظار تأیید",
  PAID: "پرداخت تأییدشده",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغوشده"
};

function dateFa(value: Date | null) {
  return value
    ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeZone: "Asia/Tehran" }).format(value)
    : "تعیین نشده";
}

function renderPlan(value: unknown) {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object" && !Array.isArray(value) && value !== null && "content" in value && typeof value.content === "string") {
    return value.content;
  }
  if (typeof value === "object" && !Array.isArray(value) && value !== null && "fileObjectKey" in value) return "";
  return JSON.stringify(value, null, 2);
}

function PlanSection({ title, value, programId, kind }: { title: string; value: unknown; programId: string; kind: "nutrition" | "training" }) {
  const content = renderPlan(value);
  const planObject = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const hasFile = typeof planObject.fileObjectKey === "string";
  if (!content && !hasFile) return null;
  const fileUrl = `/api/client/program-files?programId=${encodeURIComponent(programId)}&kind=${kind}`;
  return <section className="client-plan-section">
    <h3>{title}</h3>
    {content && <pre>{content}</pre>}
    {hasFile && <div className="client-plan-file">
      <div className="actions">
        <a className="text-link" href={fileUrl} target="_blank" rel="noopener noreferrer">مشاهده PDF</a>
        <a className="text-link" href={fileUrl + "&mode=download"}>دریافت PDF</a>
      </div>
      <iframe title={title + " PDF"} src={fileUrl} loading="lazy" referrerPolicy="no-referrer" />
    </div>}
  </section>;
}

export default async function ClientDashboardPage() {
  const { data: session } = await auth.getSession();
  const identity = session?.user as { role?: string; email?: string; emailVerified?: boolean } | undefined;
  if (!identity) redirect("/auth/sign-in?redirectTo=/dashboard");
  if (identity.role === "admin") redirect("/admin");
  if (identity.emailVerified !== true) {
    return <main className="page"><div className="container auth-wrap">
      <span className="eyebrow">TANORA / CLIENT AREA</span>
      <h1>تأیید ایمیل لازم است</h1>
      <p>برای نمایش امن اطلاعات برنامه، ابتدا ایمیل حساب را تأیید کن و سپس دوباره وارد شو.</p>
      <Link className="btn" href={"/auth/verify?email=" + encodeURIComponent(identity.email || "")}>رفتن به تأیید ایمیل</Link>
      <div className="actions"><SignOutButton /></div>
    </div></main>;
  }

  const account = await getVerifiedClientAccount();
  if (!account) redirect("/auth/sign-in?redirectTo=/dashboard");

  const [programs, orders] = await Promise.all([
    prisma.clientProgram.findMany({
      where: { userId: account.id, status: { in: ["ACTIVE", "PAUSED", "COMPLETED"] } },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }]
    }),
    prisma.manualOrder.findMany({
      where: { accountUserId: account.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        orderNumber: true, programName: true, durationMonths: true, amountToman: true,
        status: true, createdAt: true, approvedAt: true, deliveredAt: true
      }
    })
  ]);

  return <main className="page"><div className="container">
    <div className="admin-head">
      <div><span className="eyebrow">TANORA / CLIENT AREA</span><h1>حساب کاربری</h1>
        <p>{account.fullName || account.email} · برنامه‌ها و سفارش‌های متصل به حساب تو</p>
      </div>
      <SignOutButton />
    </div>

    <section className="client-dashboard-section">
      <div className="admin-section-head"><h2>برنامه‌های من</h2><span className="notice">{programs.length} برنامه</span></div>
      {programs.length === 0
        ? <div className="panel"><h3>هنوز برنامه‌ای برای حسابت فعال نشده است.</h3><p>پس از بررسی سفارش و آماده‌شدن برنامه توسط تیم TANORA، محتوای اختصاصی از همین بخش نمایش داده می‌شود.</p></div>
        : <div className="client-program-list">{programs.map(program=><article className="panel client-program-card" key={program.id}>
          <div className="order-result-head">
            <div><span className="eyebrow">{programKindFa[program.kind] || program.kind}</span><h2>{program.durationMonths} ماه</h2></div>
            <strong>{programStatusFa[program.status] || program.status}</strong>
          </div>
          <p>شروع: {dateFa(program.startsAt)} · پایان: {dateFa(program.endsAt)}</p>
          <PlanSection title="برنامه غذایی" value={program.nutritionPlan} programId={program.id} kind="nutrition" />
          <PlanSection title="برنامه تمرینی" value={program.trainingPlan} programId={program.id} kind="training" />
          {!program.nutritionPlan && !program.trainingPlan && <p>جزئیات برنامه هنوز ثبت نشده است.</p>}
        </article>)}</div>}
    </section>

    <ClientCheckIn locale="fa" />
    <ClientProgressPhotos locale="fa" />

    <section className="client-dashboard-section">
      <div className="admin-section-head"><h2>سفارش‌های من</h2><Link className="text-link" href="/order">ثبت درخواست جدید</Link></div>
      {orders.length === 0
        ? <div className="panel"><p>سفارشی که هنگام ورود به حساب ثبت شده باشد هنوز به این بخش متصل نیست. می‌توانی سفارش‌ها را با کد سفارش و شماره تلفن از صفحه پیگیری دنبال کنی.</p><Link className="btn secondary dark-text" href="/order">رفتن به سفارش‌ها</Link></div>
        : <div className="admin-order-list">{orders.map(order=><article className="panel admin-order" key={order.orderNumber}>
          <div className="order-result-head"><div><span className="eyebrow">{order.orderNumber}</span><h3>{order.programName}</h3></div><strong>{orderStatusFa[order.status] || order.status}</strong></div>
          <p>{order.durationMonths ? order.durationMonths + " ماه" : "مدت نامشخص"} · مبلغ: {order.amountToman ? Number(order.amountToman).toLocaleString("fa-IR") + " تومان" : "در انتظار اعلام مبلغ"}</p>
          <p className="notice">ثبت: {dateFa(order.createdAt)}{order.approvedAt ? " · تأیید پرداخت: " + dateFa(order.approvedAt) : ""}{order.deliveredAt ? " · تکمیل: " + dateFa(order.deliveredAt) : ""}</p>
          <Link className="text-link" href="/order">پیگیری و پرداخت سفارش</Link>
        </article>)}</div>}
    </section>

    <section className="client-dashboard-section">
      <div className="panel">
        <h2>اتصال سفارش قبلی به حساب</h2>
        <p>اگر سفارشی را پیش از ورود به حساب ثبت کرده‌ای، با کد سفارش و همان شماره تماس ثبت‌شده آن را به این حساب متصل کن.</p>
        <ClaimOrderForm locale="fa" />
      </div>
    </section>

    <div className="band"><h2>حریم خصوصی برنامه‌ها</h2><p>برنامه‌ها و عکس‌های پیشرفت فقط از طریق حساب تأییدشده قابل مشاهده‌اند. بارگذاری عکس تنها پس از تنظیم کلیدهای خصوصی ذخیره‌سازی روی Worker فعال می‌شود.</p></div>
    <div className="actions"><Link className="text-link" href="/">بازگشت به سایت</Link></div>
  </div></main>;
}
