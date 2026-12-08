# TANORA — Health · Nutrition · Science

**CHANGE WITH SCIENCE.**

Bilingual Persian/English nutrition and fitness platform for the Iranian market.

## Current application
The Next.js App Router project now contains:
- Branded landing page using the TANORA forest-green / ivory / sage / bronze system.
- Programs overview for personalized nutrition, training, combined plans and one-to-one coaching.
- Free adult calculators: Mifflin–St Jeor BMR, TDEE activity estimate, BMI and educational macro estimate.
- TANORA AI chat interface with a server-side OpenAI-compatible chat-completions adapter.
- Initial pages for free consultation, science magazine, daily news and policies.
- Server-side environment variables for AI provider configuration.

## Run locally
1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Run `npm run dev`.
5. Open http://localhost:3000.

## Environment
AI assistant requires these server-only environment variables:
- `AI_BASE_URL`
- `AI_API_KEY`
- `AI_MODEL`

Never put API keys in frontend code or commit credentials. Without these variables the AI endpoint returns a clear not-configured response.

## Brand
- Forest Green `#243A30`
- Warm Ivory `#F2EFE6`
- Sage Green `#A9B8A8`
- Muted Bronze `#B68A63`
- Charcoal `#252A27`
- Persian: Peyda headings, Vazirmatn body
- English: Manrope headings, Inter body
- Main slogan: CHANGE WITH SCIENCE.
- Target domain: `tanorahealth.com`
- Instagram: `tanora.health`
- Business contact: `09113898183`

See [TANORA-OWNER-BRIEF.md](./TANORA-OWNER-BRIEF.md) and [IMPLEMENTATION-STATUS.md](./IMPLEMENTATION-STATUS.md) for business requirements and remaining work.

## Not production-ready
Authentication, role-based client/admin access, database persistence, private progress-photo storage, secure purchased-file delivery, real consultation submission, payment gateway callbacks, news ingestion, editorial CMS, scheduled jobs, backup/restore, and production deployment still need implementation and testing. The body-photo tool is not active. The refund promise is a draft until objective criteria and legal terms are approved. No prices are published until owner approval.

The CI workflow runs dependency installation, TypeScript type checking and a Next.js production build on pushes and pull requests.
