# TANORA — Health · Nutrition · Science

**CHANGE WITH SCIENCE.**

Bilingual Persian/English nutrition and fitness platform for the Iranian market.

## Run locally
1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Configure `DATABASE_URL` with Neon's pooled connection and `DIRECT_URL` with its direct (non-pooled) connection.
5. Run `npx prisma db push` for local prototyping, or use reviewed migrations for production.
6. Run `npm run dev` and open http://localhost:3000.

## Free Cloudflare deployment

TANORA uses the OpenNext Cloudflare adapter to run the Next.js App Router application on Cloudflare Workers.

- Target free public URL: https://tanora-health.tanora.workers.dev
- On 2026-12-15, the Cloudflare account-level `workers.dev` suffix was changed from `amirhosseinmarzoughi` to `tanora` to remove the personal-name label.
- The old `amirhosseinmarzoughi.workers.dev` suffix no longer routes to the account's Workers. Cloudflare warned that the new suffix may take a few minutes to accept requests; the new URL must pass the deployment smoke tests before being treated as fully live.
- Wrangler is configured with `workers_dev: true` and no custom-domain route. The project does not own or use `tanora-health.com`; no paid domain was purchased.
- The deployment and scheduled-news workflows resolve the current account suffix from Cloudflare rather than hard-coding it.
- A custom `.com` domain requires owning/registering that domain and adding it as an active Cloudflare zone.

### Deployment
1. GitHub Actions deploys the Worker on pushes to `main`.
2. The deploy workflow uses the repository secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_URL` and `CRON_SECRET`.
3. The Worker also has the encrypted Neon Object Storage secrets `NEON_STORAGE_ACCESS_KEY_ID` and `NEON_STORAGE_SECRET_ACCESS_KEY`.
4. The runtime uses Neon's pooled `DATABASE_URL`. Keep any direct database URL private and use it only for schema operations.
5. The news schedule uses `CRON_SECRET` and the Cloudflare API credentials to resolve the current free workers.dev host.

Never put database URLs, API keys, or cron tokens in GitHub commits, public Wrangler vars, or client-side code.

## Current capabilities
- TANORA-branded responsive landing page and Persian/English routes.
- Personalized nutrition, training, combined-plan and one-to-one coaching request flow. Prices are assigned by the owner per order rather than invented or publicly displayed.
- Educational BMR/TDEE/BMI and macro calculators.
- TANORA AI chat endpoint using Cloudflare Workers AI by default, with optional server-side external provider configuration.
- Consultation form/API with minimum age 16, Tehran-time age validation and guardian consent rules for ages 16–17.
- Email/password registration, sign-in and email OTP verification through Neon Auth.
- Manual card-to-card order workflow:
  1. Customer submits an order request and receives an order number.
  2. Owner reviews the request, sets its price in Toman and configures the destination card in the admin panel.
  3. Customer looks up the order using the order number and phone number, views the card details and submits the payer name and bank tracking/reference number.
  4. The order remains unconfirmed until the owner checks the bank account and manually approves the transfer.
  5. Only after approval does the order become paid; the owner can then mark it delivered.
- Admin dashboard for bank-card settings, manual order review, consultation management and bilingual scientific-article drafting/publishing.
- The owner's verified Neon Auth account has the `admin` role. Bank/card settings are present in the database; actual card values are deliberately not stored in this repository.
- Verified client portal at `/dashboard` and `/en/dashboard`, with account-owned orders and server-side delivery of active nutrition/training plans.
- Private PDF delivery route for active client programs. It verifies the signed-in account owns the program, checks the program-file object key and issues a short-lived private download URL.
- Two clearly labeled TEST ONLY PDFs (nutrition and training) are attached to the sample client program. Both are listed in the client dashboard with View PDF and Download PDF actions. The test files are not real client advice.
- Admin program manager for creating drafts or active client plans and managing program status. Only verified Neon Auth accounts appear as client records after first portal access. Orders are linked to an account only when submitted while signed in; anonymous/older orders are not auto-claimed.
- Private Neon Object Storage bucket `tanora-private`. Worker storage credentials are present as encrypted Secrets. The customer progress-photo API supports JPEG/PNG/WebP validation, a 10 MB limit, explicit consent, account ownership checks, a 40-photo account cap, private signed links and client-owned deletion. Do not invite real clients to upload photos until a synthetic upload/view/delete test and admin-access test pass.
- PostgreSQL schema for clients, orders, programs, check-ins, progress-photo metadata, editorial sources, news, articles, manual orders, bank settings and audit logs.
- Database-backed news and science-journal display pages with source attribution and individual article pages.
- Scheduled RSS ingestion with source-host allowlists, publication-date checks and duplicate checks.
- GitHub Actions CI for dependency installation, type checking and production build.

## Database
The Neon project is provisioned. The primary branch includes the application schema, the `ManualOrder` and `BankSettings` tables and the private `tanora-private` object-storage bucket. The idempotent Prisma migration for the manual order and bank settings tables is stored under `prisma/migrations`.

## Latest verification — 2026-12-15
- Before the Cloudflare suffix change, all 9 sampled public routes were live: `/`, `/programs`, `/tools`, `/consultation`, `/ai`, `/blog`, `/news`, `/order`, and `/en`.
- The only public-page content gap found was an empty science journal (`/blog`). The news page showed 11 published items.
- The client dashboard listed the two TEST ONLY PDFs and offered View PDF and Download PDF. The automated browser session expired before the click-through route test could be completed.
- After the account suffix was changed to `tanora`, the first check of the new hostname returned a TLS certificate error. A fresh deployment and post-deployment smoke test are required before launch.

## Brand
- Forest Green `#243A30`
- Warm Ivory `#F2EFE6`
- Sage Green `#A9B8A8`
- Muted Bronze `#B68A63`
- Charcoal `#252A27`
- Persian: Peyda headings, Vazirmatn body
- English: Manrope headings, Inter body
- Slogan: CHANGE WITH SCIENCE.
- Instagram: `tanora.health`
- Phone: `09113898183`

See [TANORA-OWNER-BRIEF.md](./TANORA-OWNER-BRIEF.md) and [IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md) for scope and remaining production work.

## Still required before full commercial operation
- Re-verify the new `tanora.workers.dev` hostname after deployment and run the complete smoke test on it.
- Complete an authenticated click-through test for both client PDF View/Download actions after the customer signs in on the new hostname.
- Run a synthetic (non-personal) progress-photo upload, view, delete and admin-gallery authorization test. Until this passes, do not invite clients to upload progress photos.
- Run one real customer order and card-transfer test. The owner must check the actual bank account and manually approve payment; there is no payment gateway or automatic bank verification.
- Seed, source-check and publish the first science-journal articles. The blog is currently empty; automatic weekly article production is not active.
- Expand the verified nutrition/research news source list and monitor source quality.
- Establish database backup/restore, operational monitoring and Iranian-network reachability checks.
- A registered custom domain is optional for the free launch URL, but recommended before scaling a commercial business.

Never commit API keys, database credentials, tokens, private client data or body photos.
