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

## Cloudflare Workers deployment

TANORA uses the OpenNext Cloudflare adapter to run the existing Next.js App Router application on Cloudflare Workers.

1. Create a Cloudflare account and connect the repository, or authenticate locally with `npx wrangler login`.
2. Add the runtime variables/secrets in the Cloudflare Worker settings:
   - `DATABASE_URL`: Neon pooled connection string (hostname includes `-pooler`).
   - `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`: server-side AI provider settings.
   - `CRON_SECRET`: secret used by the scheduled news workflow. Set GitHub repository secrets `TANORA_SITE_URL` and `TANORA_CRON_SECRET` too; `TANORA_CRON_SECRET` must match the Worker `CRON_SECRET`.
   - `NEXT_PUBLIC_SITE_URL`: public site URL.
3. Keep `DIRECT_URL` private and use it only for Prisma CLI schema operations and migrations; it is not required by the running Worker.
4. Run `npm run preview` to test the Worker locally, then `npm run deploy` to publish it.
5. To deploy from GitHub Actions, add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, then run the **Deploy TANORA to Cloudflare Workers** workflow manually.

Never put database URLs, API keys, or cron tokens in GitHub commits, public Wrangler vars, or client-side code.

**Free-plan caveat:** Cloudflare Workers Free currently allows 100,000 requests per day, but the 10 ms CPU limit can be tight for server-side rendering and request handlers. Test the deployed pages and API routes under real traffic. If invocations exceed the CPU limit, the Worker returns a resource-limit error; upgrading is optional and must be approved by the owner.

## Current capabilities
- TANORA-branded responsive landing page and Persian/English routes.
- Personalized-program overview and coaching durations, with prices hidden until owner approval.
- Educational adult BMR/TDEE/BMI calculator and Persian macro estimate.
- TANORA AI interface with a server-side provider adapter.
- Consultation form/API with minimum age, Tehran-time age validation and guardian consent confirmation rules.
- Manual bank-transfer order flow: customer order request, owner-set price, per-order card details, customer transfer reference, and manual owner approval. No online payment gateway is connected.
- Prisma schema for clients, products, orders, payments, programs, check-ins, photo metadata, news and articles.
- Database-backed news and science-journal display pages with source attribution and individual article pages.
- Initial scheduled RSS news ingestion: auto-publishes validated feed items without manual owner approval, up to 20 per Tehran day and 3 per run. Requires the production domain, database, AI provider and GitHub secrets.
- GitHub Actions CI for dependency installation, type checking and production build.

## Verified build
Latest passing run: [GitHub Actions 48053634901](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48053634901).

## Brand
- Forest Green `#243A30`
- Warm Ivory `#F2EFE6`
- Sage Green `#A9B8A8`
- Muted Bronze `#B68A63`
- Charcoal `#252A27`
- Persian: Peyda headings, Vazirmatn body
- English: Manrope headings, Inter body
- Slogan: CHANGE WITH SCIENCE.
- Free Cloudflare Workers URL: `tanora-health.<account-subdomain>.workers.dev`. Deployment attempts to set the account subdomain to `tanora` if available; otherwise it safely keeps the existing free suffix. No paid domain is required for the initial launch.
- Instagram: `tanora.health`
- Phone: `09113898183`

See [TANORA-OWNER-BRIEF.md](./TANORA-OWNER-BRIEF.md) and [IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md) for full scope and remaining production work.

## Required before public launch
Owner account registration and admin-role promotion, full role-based client access, private progress-photo storage, protected PDF delivery, downloadable program fulfillment, verified Iranian payment gateway (not required for the current manual card-transfer flow), article research/generation workflow, expanded verified news sources, full editorial CMS, backups, monitoring and Iranian network reachability tests.

Never commit API keys, database credentials, tokens, private client data or body photos.
