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

TANORA uses the OpenNext Cloudflare adapter to run the Next.js App Router application on Cloudflare Workers. No paid custom domain is required for the initial launch.

- Current free public URL: https://tanora-health.amirhosseinmarzoughi.workers.dev
- Wrangler is configured with `workers_dev: true` and no custom-domain route. This avoids the previous failure caused by the unregistered `tanora-health.com` zone.
- Cloudflare's account-level `workers.dev` suffix is configurable in the dashboard. The deployment workflow tries to create the preferred suffix `tanora`; Cloudflare currently rejects that API request because this account already has an associated subdomain. To remove the account label from the URL, the owner must use Workers & Pages → Change next to “Your subdomain” and choose `tanora` if available. This is free, but has not yet been done.
- If the account suffix is changed manually, both the deployment and scheduled-news workflows resolve the current suffix from Cloudflare rather than hard-coding the old URL.
- A custom `.com` domain requires owning/registering that domain and adding it as an active Cloudflare zone.

### Deployment
1. GitHub Actions deploys the Worker on pushes to `main`.
2. The deploy workflow uses the existing GitHub repository secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_URL` and `CRON_SECRET`.
3. The runtime uses Neon's pooled `DATABASE_URL`. Keep any direct database URL private and use it only for schema operations.
4. The news schedule uses `CRON_SECRET` and the Cloudflare API credentials to resolve the current free workers.dev host.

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
- Verified client portal at `/dashboard` and `/en/dashboard`, with account-owned orders and server-side delivery of active nutrition/training plans.
- Admin program manager for creating drafts or active client plans and managing program status. Only verified Neon Auth accounts appear as client records after first portal access. Orders are linked to an account only when submitted while signed in; anonymous/older orders are not auto-claimed.
- The owner's verified Neon Auth account has the `admin` role and bank-card settings have been configured.
- PostgreSQL schema for clients, orders, programs, check-ins, progress-photo metadata, editorial sources, news, articles, manual orders, bank settings and audit logs.
- Database-backed news and science-journal display pages with source attribution and individual article pages.
- Scheduled RSS ingestion with source-host allowlists, publication-date checks and duplicate checks. Recent scheduled runs have succeeded on the free workers.dev host.
- GitHub Actions CI for dependency installation, type checking and production build.

## Database
The Neon project is provisioned. The additional `ManualOrder` and `BankSettings` tables required by the card-transfer workflow have been created on the Neon primary branch. An idempotent Prisma migration is stored under `prisma/migrations` to document the schema change and support future setup.

## Latest verification
- CI: [run 48952433690](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48952433690) — passed.
- Cloudflare deployment: [run 48952433672](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48952433672) — passed; public pages, Neon connectivity, AI API, authentication, and protected admin/client portal redirects passed.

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
- Owner registration, email verification and admin-role promotion.
- Owner entry of the real card number and cardholder name, followed by a live end-to-end order test.
- Private object storage, protected PDF/file delivery, and access-controlled progress-photo storage. Current client portal delivers plan text securely from PostgreSQL; do not upload body photos or payment receipts until private storage is deployed and tested.
- Protected PDF delivery and a complete content-management workflow.
- Expanded, verified nutrition/research news sources and the weekly science-article production workflow.
- Backups, operational monitoring and Iranian-network reachability tests.
- A registered custom domain is optional for the first free launch, but recommended for a serious public business.

Never commit API keys, database credentials, tokens, private client data or body photos.
