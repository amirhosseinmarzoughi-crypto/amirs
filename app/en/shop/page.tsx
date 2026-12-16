import Link from "next/link";

export const metadata = {
  title: "TANORA Shop & Nutrition Guide",
  description: "Explore TANORA's personalized services and the Complete Nutrition Guide."
};

const products = [
  { kind: "nutrition", n: "01", title: "Personal nutrition plan", desc: "A tailored plan for fat loss, weight or muscle gain, and body recomposition, considering food preferences, budget, allergies, restrictions and lifestyle.", action: "Request a nutrition plan" },
  { kind: "training", n: "02", title: "Personal training plan", desc: "Gym, home and calisthenics programs for beginner to advanced levels, adapted to available equipment and movement limitations.", action: "Request a training plan" },
  { kind: "coaching", n: "03", title: "One-to-one coaching", desc: "An initial review, an individualized plan, weekly check-ins and adjustments across 1, 2, 3, 6 or 12-month options.", action: "Request coaching" },
  { kind: "combined", n: "04", title: "Combined nutrition & training", desc: "A coordinated nutrition and exercise plan with regular progress reviews.", action: "Request a combined plan" }
];

export default function ShopPage() {
  return <>
    <header className="top" dir="ltr">
      <Link className="brand" href="/en">TANORA<small>HEALTH · NUTRITION · SCIENCE</small></Link>
      <nav>
        <Link href="/en/programs">Programs</Link><Link href="/en/shop">Shop</Link><Link href="/en/tools">Free tools</Link>
        <Link href="/en/consultation">Consultation</Link><Link href="/en/blog">Journal</Link><Link href="/en/order">Order tracking</Link><Link href="/shop">فارسی</Link>
      </nav>
    </header>
    <main className="page shop-page" dir="ltr">
      <div className="container">
        <section className="shop-hero">
          <span className="eyebrow">TANORA / SHOP</span>
          <h1>TANORA Shop</h1>
          <p>Educational products and personalized services designed around realistic, sustainable progress. Each request is reviewed individually. Prices are not displayed on the website at this stage.</p>
        </section>
        <section>
          <div className="section-intro" style={{marginTop:34}}>
            <div><span className="eyebrow">PERSONALIZED SERVICES</span><h2>Programs and coaching</h2></div>
            <p>Program details are confirmed after the initial request and review.</p>
          </div>
          <div className="shop-grid">
            {products.map(item => <article className="shop-card" key={item.kind}>
              <span className="number">{item.n}</span><h2>{item.title}</h2><p>{item.desc}</p>
              <div className="actions"><Link className="btn secondary dark-text" href={"/en/order?product=" + item.kind}>{item.action}</Link></div>
            </article>)}
          </div>
        </section>
        <section className="shop-book-feature" id="book">
          <div className="book-cover" aria-label="TANORA Complete Nutrition Guide cover">
            <img src="/tanora-mark.svg" alt="TANORA official mark" />
            <strong>Complete Nutrition Guide</strong>
            <span>Design your own nutrition plan</span>
            <small>CHANGE WITH SCIENCE</small>
          </div>
          <div className="shop-book-copy">
            <span className="eyebrow">TANORA DIGITAL BOOK</span>
            <h2>Complete Nutrition Guide</h2>
            <p>Rather than giving readers a fixed meal plan, this guide teaches them how to estimate energy and macronutrient needs, understand food values, plan for everyday constraints and adjust decisions using real progress trends.</p>
            <p>It is designed primarily for beginners and readers who want a practical foundation in nutrition, fat loss, weight gain and muscle building. The guide also includes an Iranian food database and budget-conscious food choices.</p>
            <div className="book-facts"><span>Version 2.0</span><span>114 pages</span><span>Persian PDF</span><span>16 main chapters</span></div>
            <h3>Topics covered</h3>
            <div className="shop-chapters">
              {[
                "Fat loss, weight gain and muscle building",
                "Calorie needs and macronutrient planning",
                "Vitamins, minerals and micronutrients",
                "Fiber, water and electrolytes",
                "Nutrition calculations and meal design",
                "Healthy, budget-friendly food choices",
                "Sample meal plans and food substitutions",
                "Common diet mistakes and supplements",
                "Progress tracking and body recomposition",
                "Meal timing and an Iranian food database",
                "Nutrition in real-life conditions, appendices and references"
              ].map((chapter, index) => <div className="shop-chapter" key={chapter}><b>{String(index + 1).padStart(2, "0")}</b><span>{chapter}</span></div>)}
            </div>
            <p className="shop-note">This is general educational content. It does not replace diagnosis, treatment or individualized medical nutrition therapy. People with medical conditions, and those who are pregnant or breastfeeding, should work with a qualified professional.</p>
            <div className="actions"><Link className="btn" href="/en/order?product=book">Request the book</Link></div>
          </div>
        </section>
        <section className="shop-end">
          <h2>Choose a starting point</h2>
          <p>Start by identifying your goals and constraints. You can submit an order request or ask for a free consultation first.</p>
          <div className="actions"><Link className="btn" href="/en/consultation">Free consultation</Link><Link className="btn secondary dark-text" href="/en/order">Track an order</Link></div>
        </section>
      </div>
    </main>
    <footer className="footer"><span>© TANORA · CHANGE WITH SCIENCE.</span><span>Instagram: tanora.health</span><small>HEALTH · NUTRITION · SCIENCE</small></footer>
  </>;
}
