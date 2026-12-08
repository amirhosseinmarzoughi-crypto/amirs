# TANORA — Health · Nutrition · Science

**CHANGE WITH SCIENCE.**

Bilingual Persian/English nutrition and fitness platform for the Iranian market.

## Run locally
1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Configure a development PostgreSQL database in `DATABASE_URL`.
5. Run `npx prisma db push` for a local prototype database, or use reviewed migrations for production.
6. Run `npm run dev` and open http://localhost:3000.

## Implemented
- TANORA-branded responsive landing page and Persian/English routes.
- Personalized program overview and coaching durations.
- Educational adult BMR/TDEE/BMI calculator.
- TANORA AI chat interface with a server-side provider adapter.
- Consultation request form and server-side API with age and guardian-consent rules.
- Initial PostgreSQL Prisma schema for users, clients, products, orders, payments, programs, weekly check-ins, progress-photo metadata, editorial sources, articles/news and audit events.
- Newsroom and science magazine route scaffolds.
- GitHub Actions CI for dependency installation, type checking and production build.

## CI verification
Latest tested commit `db85c7dece020f735a81233dccd8b9f22d17382d` passed dependency installation, TypeScript typechecking, Prisma Client generation and Next.js production build. See [GitHub Actions](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions).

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

See [TANORA-OWNER-BRIEF.md](./TANORA-OWNER-BRIEF.md) and [IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md) for the complete business scope and remaining work.

## Required before production
Production database and migrations, authentication/OTP, role-based access, private progress-photo storage, secure PDF delivery, paid checkout and verified Iranian payment callbacks, AI-provider configuration, editorial/news ingestion and publishing jobs, admin CMS, backups, monitoring, domain/DNS/hosting and Iranian network reachability testing.

Never commit API keys, database credentials, tokens, private client data or progress photos.
