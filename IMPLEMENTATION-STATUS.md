# TANORA implementation status

## Latest successful verification
- GitHub Actions run: [48052811097](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48052811097)
- Tested commit: `5e61b0f4cf3f866fd161cb23b9bc61b782b1fea9`
- Dependency installation, TypeScript typecheck, Prisma Client generation and Next.js production build: passed.
- Next.js generated 22 routes, including Persian/English pages, the AI endpoint, consultation endpoint, scheduled news endpoint, and article detail routes.

## Implemented in the repository
- Responsive TANORA landing page with a forest-green / ivory brand system and a recreated SVG emblem direction.
- Persian and English page routes.
- Personalized-program overview for nutrition, training, combined plans and coaching durations of 1, 2, 3, 6 and 12 months; prices remain hidden pending owner approval.
- Adult BMR (Mifflin–St Jeor), TDEE, BMI and macro estimates in Persian tools page; English tools include BMR, TDEE and BMI.
- TANORA AI chat interface and server-side configurable Chat Completions adapter.
- PostgreSQL Prisma schema for users, profiles, consultations, products, orders, payment attempts, programs, weekly check-ins, private progress-photo metadata, editorial sources, news, articles and audit logs.
- Bilingual consultation form and server-side API with age 16+ policy; 16–17-year-olds must provide guardian phone and consent confirmation.
- News pages now read published news records from the database and link to original sources.
- Science journal pages now list published articles and provide individual article detail routes.
- Initial RSS ingestion endpoint for BBC, Guardian, Sky Sports and ScienceDaily feeds. It checks HTTPS source hosts, source publication date, duplicate URLs and uses a server-configured AI provider to translate/summarize the supplied feed text. Successful items auto-publish without manual owner approval, capped at 20 per Tehran day and 3 per run.
- GitHub Actions schedule calls news ingestion every three hours when `TANORA_SITE_URL` and `TANORA_CRON_SECRET` repository secrets are set. Workflow runs are serialized to avoid overlapping executions.

## Not production-ready
- Production PostgreSQL database and migrations are not provisioned.
- Authentication, phone OTP, role-based client/admin access and admin CMS are not implemented.
- Consultation form persistence requires `DATABASE_URL` and a deployed/migrated database.
- No private object storage or authorization for progress-photo uploads/downloads. Do not collect client body photos yet.
- No paid checkout, verified Iranian payment gateway callbacks or protected PDF delivery.
- TANORA AI is not live until an AI provider, model and server-side credentials are configured.
- Scheduled news will not run until the domain is deployed and GitHub secrets are configured. RSS feeds have not yet been tested from the production host; nutrition-specific and official research feeds still need to be added and verified.
- Weekly science-article research/generation workflow (target 10 per week) is not implemented. Article pages only display records already published in the database.
- Domain/DNS/hosting and reachability on Iranian networks are not configured or tested.
- The supplied original WebP logo is not yet committed as a binary asset. The current SVG is a recreated design direction, not a verified exact vector export.
- The requested refund promise needs objective outcome criteria, adherence rules, exceptions and legal review before being offered as binding.
- No prices are displayed until the owner approves them.

Never commit credentials, tokens, private client information or body photos. Do not deploy until authorization, consent, private storage, payment verification, rate limits, backups and production migrations are tested.
