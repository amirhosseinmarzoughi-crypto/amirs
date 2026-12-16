import Link from "next/link";

const data = [
  ["Nutrition plans", "Personalized plans for fat loss, muscle gain, body recomposition, budget and lifestyle. Preferences and restrictions are considered."],
  ["Training plans", "Gym, home workouts and calisthenics for beginner, intermediate and advanced levels."],
  ["One-to-one coaching", "Initial review, tailored plan, weekly check-ins and adjustments."],
  ["Combined packages", "Coordinated nutrition and training with regular progress reviews."]
];

export default function Page() {
  return (
    <main className="page" dir="ltr">
      <div className="container">
        <span className="eyebrow">PERSONALIZED PROGRAMS</span>
        <h1>A plan built around you.</h1>
        <p>All programs are tailored to the client's goals, schedule, history, food preferences, budget and restrictions. The owner confirms each price before payment.</p>
        <div className="actions">
          <Link className="btn" href="/en/order">Request an order</Link>
          <Link className="btn secondary dark-text" href="/en/consultation">Free consultation</Link>
        </div>
        <div className="grid">
          {data.map((x, i) => (
            <article className="card" key={x[0]}>
              <span className="number">0{i + 1}</span>
              <h2>{x[0]}</h2>
              <p>{x[1]}</p>
              <Link href="/en/consultation">Request a free consultation →</Link>
            </article>
          ))}
        </div>
        <section className="band">
          <h2>Coaching durations</h2>
          <p>1, 2, 3, 6 and 12 months. Weekly check-ins.</p>
        </section>
        <p className="notice">
          At the end of the agreed period, customers who followed the program and submitted the agreed weekly check-ins may request a review if the pre-agreed outcome metrics show no improvement. This is an individual review process, not an automatic refund.{" "}
          <Link href="/en/policies">Read the full refund policy</Link>
        </p>
        <Link href="/en">Back home</Link>
      </div>
    </main>
  );
}