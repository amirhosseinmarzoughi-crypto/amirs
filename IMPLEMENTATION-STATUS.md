# TANORA implementation status — 2026-12-12

## Confirmed infrastructure and latest tests
- GitHub repository: `amirhosseinmarzoughi-crypto/amirs`, branch `main`.
- Neon PostgreSQL project `tanora-health`, primary branch is ready.
- Cloudflare Worker: `tanora-health`.
- Current free public endpoint: `https://tanora-health.amirhosseinmarzoughi.workers.dev`.
- Wrangler uses `workers_dev: true` and no longer attempts to attach the unpurchased `tanora-health.com` custom domain.
- CI run [48944462478](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48944462478) passed.
- Cloudflare deployment run [48944462506](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48944462506) passed, including public-page, order-page, Neon health, AI, authentication and admin-route smoke tests.
- The deployment workflow tried to change the account workers.dev suffix to `tanora`, but Cloudflare returned error 10036 because the account already has an associated subdomain. It safely retained the existing suffix. The owner can change it manually in Workers & Pages settings if the preferred suffix is available.
- Scheduled news ingestion continues to use the Cloudflare API to resolve the current account suffix and has passed on the free workers.dev host.

## Implemented in code
- Responsive TANORA landing page and Persian/English routes.
- Personalized program request flow for nutrition, training, coaching and combined plans, with 1, 2, 3, 6 and 12-month durations.
- Adult BMR (Mifflin–St Jeor), TDEE, BMI and macro calculators.
- TANORA AI endpoint, using Cloudflare Workers AI by default, with optional server-side external OpenAI-compatible provider adapter.
- Consultation form/API with minimum age 16; 16–17-year-olds require guardian phone and consent.
- Neon Auth email/password registration and sign-in, followed by email OTP verification.
- Admin route and API checks requiring an authenticated session with the `admin` role.
- Manual card-transfer order portal:
  - Customer submits their details and a program request; the server creates an order number.
  - Owner sets the amount in Toman and enters bank/card details in the admin dashboard.
  - Customer tracks the order with the order number and phone, sees the card number only when the order is awaiting payment, and reports payer name plus bank tracking/reference code.
  - Reported transfers remain pending until the owner checks the actual bank account and approves them.
  - Approval changes the order to paid; the owner can mark it delivered.
  - No payment gateway or automatic bank verification is connected.
- Admin dashboard supports bank-card settings, owner-set order amounts, approval/rejection of reported transfers and delivery status.
- Verified client account portal is available at `/dashboard` (Persian) and `/en/dashboard` (English). Successful sign-in returns to the requested portal; admin-role accounts are redirected to `/admin`.
- A verified Neon Auth identity is mapped to the app's `User` row through a unique `authUserId`. Phone is optional until provided in an authenticated order request. Manual orders submitted while signed in are linked through `accountUserId`; older anonymous orders remain unlinked and continue to use order-code/phone tracking.
- Admins can create draft or active client programs, enter nutrition/training plan text, manage program status, and keep internal coach notes hidden from the customer. Active, paused and completed plans are rendered server-side only for the matching verified account.
- Client portal access routes are included in deployment smoke tests. CI and Cloudflare deploy run [48952433690](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48952433690) and [48952433672](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/48952433672) passed on 2026-12-12.
- Prisma schema for users, profiles, consultations, products, orders, payment attempts, programs, check-ins, private progress-photo metadata, sources, news, articles, manual orders, bank settings and audit logs.
- News and science-journal pages read published records from PostgreSQL.
- Scheduled RSS ingestion validates HTTPS source hosts, publication dates and duplicate URLs before automatic publishing.

## Database change completed on 2026-12-12
- Verified that `ManualOrder` and `BankSettings` were missing from Neon although the models and routes were in the repository.
- Created both tables and the required indexes on the Neon primary branch. This was additive; no existing tables or rows were deleted.
- Added an idempotent Prisma migration under `prisma/migrations/20261212120000_add_manual_orders_and_bank_settings` to document the new tables for future database setup.

## Still required
- Owner must register and verify their account once. The owner account then needs its Neon Auth `role` set to `admin`; public sign-up does not grant admin rights automatically.
- The owner has entered bank-card settings in the admin panel; actual card values are not reproduced in project notes.
- End-to-end test of a real customer order and transfer report is still required.
- Protected PDF/file delivery through a private object-storage bucket, signed or session-authorized downloads, and file lifecycle controls. Current plan delivery is secure on-screen rendering from the database; PDFs are not yet enabled.
- Private object storage and access authorization for progress photos. Do not collect body photos or payment receipts yet.
- Full editorial CMS and automated weekly science-article research/generation workflow. The article pages currently show published database records; no articles are seeded.
- More verified nutrition and official research news sources.
- Backup/restore procedure, operational monitoring and Iranian-network reachability tests.
- The account's workers.dev suffix still contains its current account label. A free branded suffix can be chosen in Cloudflare Workers & Pages settings if the desired name is available. The dashboard change has not been performed.
- A registered custom domain is not required for the temporary free launch URL, but it is recommended before scaling a commercial business.

## Safety and data handling
- Never commit API keys, database credentials, tokens, personal customer data or progress photos.
- Do not claim a transfer is paid based only on a customer-submitted reference code; manual bank-account verification is required.
- Do not collect body photos until private storage and authorization are implemented.
