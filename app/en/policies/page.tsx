import Link from "next/link";

export default function Page() {
  return (
    <main className="page" dir="ltr">
      <div className="container">
        <h1>Policies, privacy & refunds</h1>
        <div className="panel">
          <h2>Age and guardian consent</h2>
          <p>Programs are available from age 16. Customers aged 16–17 must provide a parent or guardian's contact number and consent before an order or consultation can be accepted.</p>

          <h2>Order information and payments</h2>
          <p>To process and track an order, TANORA collects the customer's name, phone number, date of birth, program request and relevant guardian details for minors. When a customer reports a transfer, the payer's name and bank reference number are also collected. TANORA's bank-card details are shown only for the matching order after a price has been assigned. A transfer is not confirmed until the owner checks the bank account and approves it manually.</p>
          <p>Never provide a card PIN, CVV2, expiry date or one-time password. TANORA does not request these credentials.</p>

          <h2>Photos and body information</h2>
          <p>Progress photos are optional and require explicit consent. Private storage, strict access controls and deletion procedures must be active before photos or bank receipts are uploaded. Do not upload body photos or payment receipts through the current site.</p>

          <h2>Educational tools</h2>
          <p>BMR, TDEE, BMI and any image-based body assessment are estimates for educational purposes only. They are not medical measurements, diagnoses or a substitute for individual medical advice.</p>

          <h2>Refund policy</h2>
          <p>The proposed full-refund promise for no visible change after one program period is not yet an effective guarantee. Objective outcome criteria, adherence requirements, check-ins, exceptions and applicable legal terms must be defined and reviewed before such a promise is offered.</p>

          <h2>Editorial content</h2>
          <p>News summaries and educational articles are provided for general information. Read the original source before relying on a scientific claim. Findings from cells or animals do not establish safety or effectiveness in humans.</p>
        </div>
        <Link href="/en">Back home</Link>
      </div>
    </main>
  );
}
