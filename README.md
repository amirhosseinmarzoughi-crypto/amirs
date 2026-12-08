# TANORA — Health · Nutrition · Science

**CHANGE WITH SCIENCE.**

Bilingual Persian/English nutrition and fitness platform for the Iranian market.

## Run locally
1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Configure a development PostgreSQL database in `DATABASE_URL`.
5. Run `npx prisma db push` for local prototyping, or use reviewed migrations for production.
6. Run `npm run dev` and open http://localhost:3000.

## Current capabilities
- TANORA-branded responsive landing page and Persian/English routes.
- Personalized-program overview and coaching durations, with prices hidden until owner approval.
- Educational adult BMR/TDEE/BMI calculator and Persian macro estimate.
- TANORA AI interface with a server-side provider adapter.
- Consultation form/API with minimum age, Tehran-time age validation and guardian consent confirmation rules.
- Initial Prisma schema for clients, products, orders, payments, programs, check-ins, photo metadata, news and articles.
- Database-backed news and science-journal display pages with source attribution and individual article pages.
- Initial scheduled RSS news ingestion: auto-publishes validated feed items without manual owner approval, up to 20 per Tehran day and 3 per run. Requires the production domain, database, AI provider and GitHub secrets.
- GitHub Actions CI for dependency installation, type checking and production build.

## Verified build
Latest passing run: [GitHub Actions 48053286526](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48053286526), commit `1cf4a6326f697814f95f4c22022c11597c4bd259`.

## Brand
- Forest Green `#243A30`
- Warm Ivory `#F2EFE6`
- Sage Green `#A9B8A8`
- Muted Bronze `#B68A63`
- Charcoal `#252A27`
- Persian: Peyda headings, Vazirmatn body
- English: Manrope headings, Inter body
- Slogan: CHANGE WITH SCIENCE.
- Target domain: `tanorahealth.com`
- Instagram: `tanora.health`
- Phone: `09113898183`

See [TANORA-OWNER-BRIEF.md](./TANORA-OWNER-BRIEF.md) and [IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md) for full scope and remaining production work.

## Required before launch
Production database and migrations, OTP authentication, role-based client/admin access, private progress-photo storage, protected PDF delivery, paid checkout and verified Iranian payment gateways, AI-provider configuration, article research/generation workflow, expanded verified news sources, admin CMS, backups, monitoring, hosting/DNS/domain and Iranian network reachability tests.

Never commit API keys, database credentials, tokens, private client data or body photos.
