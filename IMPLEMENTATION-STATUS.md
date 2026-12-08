# TANORA implementation status

## Verified in GitHub Actions
Latest successful production build: workflow run 48051069643, commit `db85c7dece020f735a81233dccd8b9f22d17382d`.
- Dependency installation: passed.
- TypeScript typecheck: passed.
- Prisma Client generation: passed.
- Next.js 15.5 production build: passed.
- 21 application routes generated, including Persian and English routes.

## Implemented in repository
- Responsive TANORA landing page and brand design system.
- Persian routes and initial English route set.
- Personalized-program overview for nutrition, training, combined plans and coaching durations 1, 2, 3, 6 and 12 months.
- Adult BMR (Mifflin–St Jeor), TDEE, BMI and macro estimates in Persian tools page; English page has BMR, TDEE and BMI.
- TANORA AI chat UI plus server-side configurable Chat Completions adapter.
- PostgreSQL Prisma schema for users, profiles, consultation requests, products, orders, payment attempts, programs, weekly check-ins, private progress-photo metadata, editorial sources, news, articles and audit logs.
- Consultation form with server-side validation, age 16+ policy and guardian contact/consent requirement for ages 16–17.
- Newsroom, science magazine and privacy/policy scaffolds.
- CI workflow for install, typecheck and production build.

## Not production-ready
- No production PostgreSQL database or migration has been applied.
- No authentication, OTP, admin/client role enforcement or admin CMS.
- Consultation API requires `DATABASE_URL`; it is not live until a database is provisioned and migrated.
- No private object storage or upload/download authorization for progress photos. Do not collect body images yet.
- No paid-plan checkout, payment gateway integration/verification or secure purchased-file delivery.
- AI interface is not live until a provider, model and server-side secrets are configured.
- News/article ingestion, translation, scheduling and automated publishing are not implemented. The newsroom pages now describe the owner's requested no-manual-approval policy, gated by source/date/duplicate verification; no content is automatically published yet.
- No deployed domain, hosting configuration or Iran-network reachability tests.
- Owner logo supplied as WebP has not yet been added as the original binary; current public SVG is a hand-recreated vector direction and requires owner approval.
- Refund guarantee must have objective criteria, adherence rules and legal review before publication.
- No pricing is displayed until owner approval.

Never commit credentials, tokens, private client data or body photos. Do not deploy until authorization, consent, private storage, payment verification, rate limits, backups and production migrations are tested.
