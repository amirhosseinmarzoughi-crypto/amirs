import Link from "next/link";

const items = [
  ["برنامه غذایی", "کاهش چربی، افزایش وزن و عضله‌سازی، بازترکیب بدنی و برنامه اقتصادی؛ با درنظرگرفتن ذائقه، بودجه، آلرژی و محدودیت غذایی."],
  ["برنامه ورزشی", "بدنسازی باشگاه، تمرین در خانه و کالستنیکس؛ برای سطح مبتدی، متوسط و پیشرفته."],
  ["مربیگری یک‌به‌یک", "ارزیابی اولیه، برنامه اختصاصی، چک‌این هفتگی و اصلاح برنامه در طول دوره."],
  ["پکیج ترکیبی", "ترکیب برنامه غذایی و تمرینی با پیگیری ماهانه و هفتگی."]
];

export default function Programs() {
  return (
    <main className="page">
      <div className="container">
        <span className="eyebrow">PERSONALIZED PROGRAMS</span>
        <h1>برنامه‌ای که با تو ساخته می‌شود.</h1>
        <p>همه برنامه‌ها با توجه به هدف، سابقه، سبک زندگی، محدودیت‌ها و ترجیحات فرد شخصی‌سازی می‌شوند. مبلغ هر سفارش پس از بررسی در پنل مدیریت تعیین می‌شود.</p>
        <div className="actions">
          <Link className="btn" href="/order">ثبت درخواست سفارش</Link>
          <Link className="btn secondary dark-text" href="/consultation">درخواست مشاوره رایگان</Link>
        </div>
        <div className="grid">
          {items.map((x, i) => (
            <article className="card" key={x[0]}>
              <span className="number">0{i + 1}</span>
              <h2>{x[0]}</h2>
              <p>{x[1]}</p>
              <Link href="/consultation">درخواست مشاوره رایگان ←</Link>
            </article>
          ))}
        </div>
        <section className="band" style={{ marginTop: 30 }}>
          <h2>مدت دوره‌ها</h2>
          <div className="tiles">
            {["۱ ماه", "۲ ماه", "۳ ماه", "۶ ماه", "۱۲ ماه"].map(x => (
              <div className="tile" key={x}>
                <strong>{x}</strong>
                <span>قیمت پس از ارزیابی و تأیید مدیریت</span>
              </div>
            ))}
          </div>
        </section>
        <p className="notice">
          در پایان بازه توافق‌شده، در صورت اجرای برنامه و ارسال چک‌این‌های هفتگی و نبود بهبود در شاخص‌های از پیش ثبت‌شده، می‌توان درخواست بازبینی نتیجه ثبت کرد. این فرایند بررسی موردی است و به‌معنای بازپرداخت خودکار نیست.{" "}
          <Link href="/policies">مشاهده سیاست کامل بازپرداخت</Link>
        </p>
      </div>
    </main>
  );
}