# TANORA implementation status

## Committed in this development increment
- Replaced initial scaffold with branded TANORA landing page.
- Added navigation to programs, free tools, free consultation, AI assistant, science journal and daily news.
- Added interactive adult BMR/TDEE/BMI/macronutrient estimator using Mifflin–St Jeor and activity multipliers.
- Added an AI assistant interface and server-side generic Chat Completions adapter guarded by server environment variables.
- Added programs overview and durations without unapproved pricing.
- Added age eligibility and editorial/privacy policy pages.
- Updated owner requirements and project setup metadata.

## Not production-ready
- Supplied WebP logo assets, full previous V2 components and complete Prisma schema are not yet imported into this repo.
- AI will remain unavailable until a supported provider/model is selected and server-only credentials are configured.
- Authentication and role-based access are not implemented.
- Client program ordering, account dashboard, secure PDF delivery and private photo storage are not implemented.
- Consultation form persistence and guardian consent workflow still need database-backed implementation.
- RSS/news acquisition, translation/summary jobs, duplicate detection, editor approval and article CMS are not implemented.
- Payment gateways are not connected; merchant accounts and callback verification are required.
- Refund guarantee wording needs measurable criteria and legal review.
- Domain/DNS/hosting and Iranian network reachability need setup and testing.

Never commit secrets, private client records or body images. Do not deploy until authorization, consent, storage, payment, rate limits, backups and production build have been verified.
