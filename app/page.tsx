const sections = [
  ["برنامه غذایی","کاهش چربی، عضله‌سازی و بازترکیب بدنی؛ متناسب با شرایط، سلیقه و محدودیت‌های غذایی."],
  ["برنامه ورزشی","بدنسازی، تمرین در خانه و کالستنیکس برای سطوح مختلف."],
  ["مربیگری یک‌به‌یک","برنامه اختصاصی با بررسی هفتگی و پیگیری روند پیشرفت."],
  ["ابزارهای رایگان","محاسبه BMR، TDEE، BMI و تخمین درشت‌مغذی‌ها."],
  ["هوش مصنوعی TANORA","دستیار هوشمند برای آموزش عمومی تغذیه و تمرین؛ نه جایگزین متخصص سلامت."],
  ["مجله علمی و اخبار","مقالات تحلیلی و خبرهای ترجمه‌شده با ذکر منبع و تاریخ."]
];
export default function Home(){
 return <main>
  <header className="top"><a className="brand" href="/">TANORA<span>HEALTH · NUTRITION · SCIENCE</span></a><nav><a href="#services">خدمات</a><a href="#tools">ابزارها</a><a href="#knowledge">دانش و اخبار</a><a href="/ai">هوش مصنوعی</a></nav></header>
  <section className="hero"><p className="eyebrow">HEALTH · NUTRITION · SCIENCE</p><h1>تغییر با علم.</h1><p className="lead">مسیر تغذیه و تمرینت را آگاهانه، شخصی‌سازی‌شده و پایدار بساز.</p><div className="actions"><a className="btn" href="#services">شروع مسیر</a><a className="btn ghost" href="/consultation">مشاوره رایگان</a></div><small>CHANGE WITH SCIENCE.</small></section>
  <section id="services" className="section"><p className="eyebrow">TANORA PLATFORM</p><h2>یک مسیر کامل برای پیشرفت</h2><div className="grid">{sections.map(([title,desc])=><article className="card" key={title}><h3>{title}</h3><p>{desc}</p></article>)}</div></section>
  <section id="tools" className="band"><h2>ابزارهای رایگان</h2><p>BMR · TDEE · BMI · محاسبه درشت‌مغذی‌ها · ارزیابی تقریبی ترکیب بدن</p><a href="/tools">ورود به ابزارها ←</a></section>
  <section id="knowledge" className="section"><h2>دانش، شواهد و خبر</h2><p>محتوای علمی با منبع مشخص؛ خبرهای ورزشی و تغذیه‌ای با ترجمه و بررسی انسانی پیش از انتشار.</p><div className="actions"><a className="btn" href="/blog">مجله علمی</a><a className="btn ghost" href="/news">اخبار روز</a></div></section>
  <footer>© TANORA · CHANGE WITH SCIENCE. <span>قیمت‌ها و خدمات پس از تأیید مدیریت منتشر می‌شوند.</span></footer>
 </main>;
}