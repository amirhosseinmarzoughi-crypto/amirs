import Link from "next/link";

export const metadata = {
  title: "فروشگاه محصولات و کتاب تغذیه",
  description: "محصولات و خدمات TANORA و معرفی کتاب راهنمای کامل تغذیه؛ CHANGE WITH SCIENCE."
};

const products = [
  { kind: "nutrition", n: "01", title: "برنامه غذایی شخصی", desc: "برنامه متناسب با هدف کاهش چربی، افزایش وزن و عضله‌سازی یا بازترکیب بدنی؛ با توجه به ذائقه، بودجه، حساسیت‌ها، محدودیت‌ها و سبک زندگی.", action: "ثبت درخواست برنامه غذایی" },
  { kind: "training", n: "02", title: "برنامه تمرینی شخصی", desc: "برنامه تمرین در باشگاه، خانه یا کالستنیکس؛ از سطح مبتدی تا پیشرفته و متناسب با تجهیزات و محدودیت‌های حرکتی.", action: "ثبت درخواست برنامه تمرینی" },
  { kind: "coaching", n: "03", title: "مربیگری یک‌به‌یک", desc: "ارزیابی اولیه، طراحی مسیر اختصاصی، بررسی هفتگی پیشرفت و اصلاح برنامه در طول دوره‌های ۱، ۲، ۳، ۶ یا ۱۲ ماهه.", action: "درخواست مربیگری" },
  { kind: "combined", n: "04", title: "پکیج ترکیبی تغذیه و تمرین", desc: "برنامه غذایی و تمرینی هماهنگ برای مدیریت هم‌زمان تغذیه، فعالیت بدنی و پیگیری روند پیشرفت.", action: "ثبت درخواست پکیج ترکیبی" }
];

export default function ShopPage() {
  return <>
    <header className="top">
      <Link className="brand" href="/">TANORA<small>HEALTH · NUTRITION · SCIENCE</small></Link>
      <nav>
        <Link href="/programs">برنامه‌ها</Link><Link href="/shop">فروشگاه</Link><Link href="/tools">ابزارهای رایگان</Link>
        <Link href="/consultation">مشاوره</Link><Link href="/blog">مجله علمی</Link><Link href="/order">پیگیری سفارش</Link><Link href="/en/shop">EN</Link>
      </nav>
    </header>
    <main className="page shop-page">
      <div className="container">
        <section className="shop-hero">
          <span className="eyebrow">TANORA / SHOP</span>
          <h1>فروشگاه TANORA</h1>
          <p>محصولات آموزشی و خدمات شخصی‌سازی‌شده برای ساختن یک مسیر واقع‌بینانه و پایدار. هر سفارش با توجه به هدف و شرایط فرد بررسی می‌شود؛ مبلغ پیش از تأیید نهایی مدیریت در سایت نمایش داده نمی‌شود.</p>
        </section>

        <section>
          <div className="section-intro" style={{marginTop:34}}>
            <div><span className="eyebrow">PERSONALIZED SERVICES</span><h2>خدمات و برنامه‌های اختصاصی</h2></div>
            <p>جزئیات هر برنامه پس از دریافت اطلاعات اولیه و بررسی درخواست مشخص می‌شود.</p>
          </div>
          <div className="shop-grid">
            {products.map(item => <article className="shop-card" key={item.kind}>
              <span className="number">{item.n}</span><h2>{item.title}</h2><p>{item.desc}</p>
              <div className="actions"><Link className="btn secondary dark-text" href={"/order?product=" + item.kind}>{item.action}</Link></div>
            </article>)}
          </div>
        </section>

        <section className="shop-book-feature" id="book">
          <div className="book-cover" aria-label="جلد معرفی کتاب راهنمای کامل تغذیه">
            <img src="/tanora-mark.svg" alt="نشان رسمی TANORA" />
            <strong>راهنمای کامل تغذیه</strong>
            <span>رژیم خودت را خودت طراحی کن</span>
            <small>CHANGE WITH SCIENCE</small>
          </div>
          <div className="shop-book-copy">
            <span className="eyebrow">TANORA DIGITAL BOOK</span>
            <h2>راهنمای کامل تغذیه</h2>
            <p>این کتاب به‌جای ارائه یک رژیم آماده، به خواننده یاد می‌دهد چگونه نیاز انرژی و درشت‌مغذی‌های خود را برآورد کند، ارزش غذایی خوراکی‌ها را بخواند، برای شرایط واقعی زندگی برنامه‌ریزی کند و با مشاهده روند بدن، تصمیم‌های تغذیه‌ای خود را اصلاح کند.</p>
            <p>مخاطب اصلی کتاب افراد مبتدی و علاقه‌مندانی هستند که می‌خواهند مبانی تغذیه، کاهش چربی، افزایش وزن و عضله‌سازی را به زبان کاربردی یاد بگیرند. مثال‌ها و بخش بانک غذایی، غذاهای رایج و ایرانی را نیز پوشش می‌دهد.</p>
            <div className="book-facts"><span>نسخه ۲٫۰</span><span>۱۱۴ صفحه</span><span>PDF فارسی</span><span>۱۶ فصل اصلی</span></div>
            <h3>در این کتاب چه می‌خوانی؟</h3>
            <div className="shop-chapters">
              {[
                "کاهش چربی، افزایش وزن و عضله‌سازی",
                "محاسبه کالری موردنیاز و تنظیم درشت‌مغذی‌ها",
                "ویتامین‌ها، مواد معدنی و ریزمغذی‌ها",
                "فیبر، آب و الکترولیت‌ها",
                "محاسبات تغذیه و طراحی وعده‌ها",
                "انتخاب غذاهای سالم و اقتصادی",
                "نمونه برنامه‌های غذایی و جایگزینی مواد غذایی",
                "اشتباهات رایج رژیم و آشنایی با مکمل‌ها",
                "اندازه‌گیری پیشرفت و بازترکیب بدنی",
                "زمان‌بندی تغذیه و بانک غذایی ایرانی",
                "تغذیه در شرایط واقعی زندگی، پیوست‌ها و منابع"
              ].map((chapter, index) => <div className="shop-chapter" key={chapter}><b>{String(index + 1).padStart(2, "0")}</b><span>{chapter}</span></div>)}
            </div>
            <p className="shop-note">این کتاب محتوای آموزشی عمومی است و جایگزین تشخیص، درمان یا برنامه تغذیه‌درمانی فردی نیست. برای بیماری‌ها، بارداری یا شیردهی و شرایط پزشکی خاص، تصمیم‌گیری باید با متخصص واجد صلاحیت انجام شود.</p>
            <div className="actions"><Link className="btn" href="/order?product=book">ثبت درخواست خرید کتاب</Link></div>
          </div>
        </section>

        <section className="shop-end">
          <h2>از کجا شروع کنی؟</h2>
          <p>برای انتخاب محصول مناسب، ابتدا هدف و شرایط خود را مشخص کن. می‌توانی درخواست سفارش ثبت کنی یا پیش از آن از مشاوره رایگان استفاده کنی.</p>
          <div className="actions"><Link className="btn" href="/consultation">درخواست مشاوره رایگان</Link><Link className="btn secondary dark-text" href="/order">پیگیری سفارش</Link></div>
        </section>
      </div>
    </main>
    <footer className="footer"><span>© TANORA · CHANGE WITH SCIENCE.</span><span>Instagram: tanora.health</span><small>HEALTH · NUTRITION · SCIENCE</small></footer>
  </>;
}
