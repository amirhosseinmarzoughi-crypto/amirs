# TANORA implementation status — 2026-12-15

## Confirmed infrastructure and latest tests
- GitHub repository: `amirhosseinmarzoughi-crypto/amirs`, branch `main`.
- Neon PostgreSQL project `tanora-health`, primary branch `br-aged-hat-bgi6418q`.
- Cloudflare Worker: `tanora-health`.
- On 2026-12-15, the Cloudflare account-level workers.dev suffix was changed from `amirhosseinmarzoughi` to `tanora`. The target endpoint is `https://tanora-health.tanora.workers.dev`.
- The old `amirhosseinmarzoughi.workers.dev` suffix is retired. After deployment run [49504396188](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/49504396188) succeeded, the new host was independently verified over HTTPS on 2026-12-15 with no TLS/runtime errors.
- Wrangler uses `workers_dev: true` and does not attempt to attach the unpurchased `tanora-health.com` custom domain.
- GitHub Actions deploys on pushes to `main`; the deployment workflow and the scheduled-news workflow both resolve the current account workers.dev suffix dynamically.
- Cloudflare Worker variables include the Neon storage endpoint and region. The encrypted Secret names `NEON_STORAGE_ACCESS_KEY_ID` and `NEON_STORAGE_SECRET_ACCESS_KEY` were verified present on 2026-12-15; values were not read.
- Neon primary branch has a private `tanora-private` bucket and Object Storage is enabled.
- Read-only database checks on 2026-12-15: bank/card settings are present; one client program, one manual order, five enabled news sources, eleven published news items, three science-article drafts (none published) and zero active progress photos. No personal payment data is recorded in this document.
- CI run [49504396167](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/49504396167) and deploy run [49504396188](https://github.com/amirhosseinmarzoughi-crypto/amirs/actions/runs/49504396188) both completed successfully on 2026-12-15. Independent browser checks verified `/`, `/news`, `/tools`, `/blog` and `/auth/sign-in`; the new free URL is `https://tanora-health.tanora.workers.dev`.
- Unauthenticated access to `/api/client/program-files` returned 401. The admin PDF upload endpoint is POST-only; an unauthenticated GET to it returned 405 as expected for the unsupported method.
- Public smoke test on the prior hostname (before the workers.dev suffix change) checked 9 routes. All loaded without visible HTTP/runtime errors. `/blog` was empty; `/news` showed 11 items.
- Customer dashboard test: sample combined program showed as active and both TEST ONLY PDF plans appeared with View PDF and Download PDF actions. The browser session expired before the click-through action test completed. Existing order/payment data was not modified.

## Implemented
- Responsive TANORA landing page and Persian/English routes.
- Personalized program request flow for nutrition, training, coaching and combined plans, with 1, 2, 3, 6 and 12-month durations.
- Adult BMR (Mifflin–St Jeor), TDEE, BMI and macro calculators.
- TANORA AI endpoint, using Cloudflare Workers AI by default, with optional server-side external OpenAI-compatible provider adapter.
- Consultation form/API with minimum age 16; 16–17-year-olds require guardian phone and consent.
- Neon Auth email/password registration and sign-in, followed by email OTP verification.
- The verified owner Neon Auth identity has the `admin` role. Admin routes and APIs enforce an authenticated admin session.
- Manual card-transfer order portal:
  - Customer submits their details and a program request; the server creates an order number.
  - Owner sets the amount in Toman and enters bank/card details in the admin dashboard.
  - Customer tracks the order using order number and phone, views the card details and submits payer name plus bank tracking/reference code.
  - Reported transfers remain pending until the owner checks the actual bank account and approves them.
  - Approval changes the order to paid; the owner can mark it delivered.
  - No payment gateway or automatic bank verification is connected.
- Bank settings row and owner-entered card settings are present in the production database. Values are intentionally not reproduced here.
- Verified client portal at `/dashboard` and `/en/dashboard`; orders and plans are account-scoped. Admins can create client programs and manage their statuses.
- Client program-file endpoint `/api/client/program-files` enforces verified session, account ownership, active/paused/completed program status, program-scoped storage keys and short-lived signed private URLs.
- Two TEST ONLY PDF objects are stored under the private bucket and linked to the sample combined program. Customer dashboard visibly lists nutrition and training PDFs with View PDF and Download PDF actions. Their test-only descriptions explicitly state they are not real coaching materials.
- Weekly client check-ins are available in Persian and English. Verified clients can submit one report every seven days per active/paused program; each report is account-scoped and the admin dashboard shows recent reports.
- Private Neon Object Storage bucket `tanora-private` is provisioned and the Worker storage key names are present as encrypted secrets. The progress-photo API includes JPEG/PNG/WebP signature validation, max 10 MB file size, explicit consent, account ownership, 40-photo cap, private URLs, client deletion and admin-only listing.
- Prisma schema for users, profiles, consultations, products, orders, payment attempts, programs, check-ins, private progress-photo metadata, sources, news, articles, manual orders, bank settings and audit logs.
- News and science-journal pages read published records from PostgreSQL.
- Scheduled RSS ingestion validates HTTPS source hosts, publication dates and duplicate URLs before automatic publishing.

## Database changes
- `ManualOrder` and `BankSettings` tables and required indexes were added to the Neon primary branch on 2026-12-12. This was additive; no existing rows were deleted.
- An idempotent Prisma migration documents those tables under `prisma/migrations/20261212120000_add_manual_orders_and_bank_settings`.
- Private bucket `tanora-private` is present and currently contains test-only program PDFs; no client progress photos are stored.

## Remaining before commercial launch
- Re-test client PDF View and Download routes after a customer signs in again on the new hostname. The old hostname's browser session does not carry over after the account suffix rename.
- Complete a synthetic progress-photo upload/view/delete test and confirm unauthorized users cannot access private objects and non-admins cannot access the admin gallery. Do not invite real clients to upload photos until this passes.
- Run one real customer order and card transfer end to end. The owner must verify the bank deposit manually; do not mark as paid from a customer-submitted tracking code alone.
- Three bilingual science-article drafts with source links are now stored with status `DRAFT`; the first publication still requires editorial review. Automated weekly research/generation remains pending.
- Expand verified nutrition/research news sources; five sources are currently enabled.
- Implement a documented database backup/restore schedule, operational monitoring and Iranian-network reachability checks.
- A custom `.com` domain is not required for the initial free workers.dev launch but is recommended for a commercial service.

## Safety and data handling
- Never commit API keys, database credentials, tokens, customer personal data or progress photos.
- Do not claim a transfer is paid until the owner verifies the bank deposit.
- Do not collect real body photos until the private storage upload/view/delete test is complete.
- Do not publish health-related content without traceable references and an editorial review.
