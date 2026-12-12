# TANORA implementation status

## Latest successful verification
- GitHub Actions run: [48053286526](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48053286526)
- Tested commit: `1cf4a6326f697814f95f4c22022c11597c4bd259`
- Dependency installation, TypeScript typecheck, Prisma Client generation and Next.js production build: passed.
- Next.js generated 22 routes, including Persian/English pages, the AI endpoint, consultation endpoint, scheduled news endpoint, and article detail routes.

## Implemented in the repository
- Responsive TANORA landing page with a forest-green / ivory brand system and a recreated SVG emblem direction.
- Persian and English page routes.
- Personalized-program overview for nutrition, training, combined plans and coaching durations of 1, 2, 3, 6 and 12 months; prices remain hidden pending owner approval.
- Adult BMR (Mifflin–St Jeor), TDEE, BMI and macro estimates in Persian tools page; English tools include BMR, TDEE and BMI.
- TANORA AI chat interface and server-side configurable Chat Completions adapter.
- PostgreSQL Prisma schema for users, profiles, consultations, products, orders, payment attempts, programs, weekly check-ins, private progress-photo metadata, editorial sources, news, articles and audit logs.
- Bilingual consultation form and server-side API with age 16+ policy; 16–17-year-olds must provide guardian phone and consent confirmation. Age is checked using Tehran calendar date.
- News pages read published records from the database, show translated summaries, original headlines, source names, publication/event dates when present, and original source links.
- Science journal pages list published articles and provide individual article detail routes.
- Initial RSS ingestion endpoint for BBC, Guardian, Sky Sports and ScienceDaily feeds. It checks HTTPS source hosts, source publication dates, duplicate URLs and uses a server-configured AI provider to translate/summarize the supplied feed text. Successful items auto-publish without manual owner approval, capped at 20 per Tehran day and 3 per run.
- GitHub Actions schedule calls news ingestion every three hours when `TANORA_SITE_URL` and `TANORA_CRON_SECRET` repository secrets are set. Workflow runs are serialized to avoid overlapping executions.

## Manual bank-transfer order flow added
- Added `ManualOrder` and `BankSettings` models and provisioned their PostgreSQL tables.
- Customer can request one of four program types and choose a duration; no price is invented or published.
- Owner dashboard can set an amount in Toman, configure the destination card and mark an order as awaiting payment.
- Customer uses the order number plus phone number to view the amount/card details and submit the bank tracking code.
- Payment remains unconfirmed until the owner manually approves it in the admin panel; there is no automated bank verification or online gateway.
- The order lookup and bank instructions are live only after deployment; owner must register and then be promoted to the admin role.

## Not production-ready
- Neon PostgreSQL is provisioned. The manual-order tables have been added directly; a full reviewed migration process is still needed for future schema changes.
- Email/password registration and email OTP verification are integrated through Neon Auth. The owner account has not yet been registered/promoted to `admin`; the admin CMS remains limited to bank settings and manual order approvals.
- Consultation form persistence requires `DATABASE_URL` and a deployed/migrated database.
- No private object storage or authorization for progress-photo uploads/downloads. Do not collect client body photos yet.
- No verified Iranian payment gateway callbacks or protected PDF delivery. Current checkout uses manual bank transfer and requires owner verification.
- The deployed Worker AI endpoint previously passed a smoke test using Cloudflare Workers AI. Optional external provider credentials are not configured.
- Scheduled news ingestion has succeeded on the current workers.dev host. Sources, particularly nutrition and official research feeds, still need to be expanded and validated.
- Weekly science-article research/generation workflow (target 10 per week) is not implemented. Article pages only display records already published in the database.
- No paid custom domain is purchased. Deployment is configured for the free Cloudflare workers.dev hostname; the account-level subdomain rename is attempted by deployment automation and falls back to the existing suffix if Cloudflare rejects it. Reachability from Iranian networks is not tested.
- The supplied original WebP logo is not yet committed as a binary asset. The current SVG is a recreated design direction, not a verified exact vector export.
- The requested refund promise needs objective outcome criteria, adherence rules, exceptions and legal review before being offered as binding.
- No prices are displayed until the owner approves them.

Never commit credentials, tokens, private client information or body photos. Do not deploy until authorization, consent, private storage, payment verification, rate limits, backups and production migrations are tested.
