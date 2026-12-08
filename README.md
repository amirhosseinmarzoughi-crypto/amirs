# TANORA — Health · Nutrition · Science

**CHANGE WITH SCIENCE.**

TANORA is a bilingual (Persian/English) nutrition and fitness platform for the Iranian market. The repository is the source of truth for the website.

## Product scope

- Personalized nutrition plans: fat loss, muscle gain, body recomposition, budget-aware plans and lifestyle-specific plans.
- Personalized training plans: gym, home training, calisthenics, beginner/intermediate/advanced and combined packages.
- One-to-one coaching with 1-, 2-, 3-, 6- and 12-month options and weekly client check-ins.
- Free tools: BMR, TDEE, BMI and macronutrient estimators.
- Optional photo-based body-composition estimate with explicit consent and uncertainty disclosure; not a diagnostic measurement.
- TANORA AI assistant, powered by a server-side model provider adapter.
- Free initial consultation request.
- Science magazine: target of 10 new reviewed articles per week.
- Newsroom: target of up to 20 translated/summarized items per day, with source links and publication/event dates, held for editorial review before publishing.
- Private client progress records and image storage. Images are visible only to the client and authorized site personnel.
- Admin CMS for products, coaching requests, articles, news, sources, users and editorial review.

## Brand system

- Primary Forest Green: `#243A30`
- Warm Ivory: `#F2EFE6`
- Sage Green: `#A9B8A8`
- Muted Bronze: `#B68A63`
- Charcoal: `#252A27`
- Persian: Peyda (headings), Vazirmatn (body and numbers)
- English: Manrope (headings), Inter (body and numbers)
- Visual direction: minimal, premium, scientific, professional, trustworthy.
- Main logo artwork supplied by the owner. Add optimized originals to `public/brand/` after confirming final transparent SVG/PNG exports.

## Business rules supplied by the owner

- Market and base currency: Iran, toman (display prices only when explicitly configured; no placeholder prices).
- Domain target: `tanorahealth.com`; Iranian network reachability must be tested with the selected hosting, DNS and CDN setup. A domain alone does not guarantee reachability.
- Phone: `09113898183`
- Instagram handle: `tanora.health`
- Telegram: to be supplied later.
- Programs are personalized; consider dietary restrictions and preferences.
- Program access requires age 16+. Clients aged 16–17 require parental consent and a parent/guardian phone number.
- Coaching durations: 1, 2, 3, 6 and 12 months. Weekly check-ins.
- Refund policy requested by owner: full refund where the client observes no change after one program period. This must be converted into precise, fair, measurable terms and reviewed before publication.
- Communication channels: Instagram and Telegram (Telegram details pending).
- No product prices until owner approves them.
- No coach credentials to be displayed until the owner provides verified details.

## Safety, privacy and editorial requirements

- Do not claim that photos can accurately measure body-fat percentage or muscle mass. Label photo-based output as an uncertain visual estimate, not diagnosis.
- Obtain explicit consent before collecting body photos; provide deletion/export controls and strict role-based access. Never make private photos publicly addressable.
- Enforce authentication and authorization server-side for all private client and admin routes.
- Use parental consent flow for 16–17-year-old clients.
- Do not publish medical diagnosis or treatment recommendations. Escalate injuries, disease, eating-disorder concerns and medical conditions to qualified professionals.
- News and research content must include original source URL, author/publisher when available, publication date, event date when distinct, translation/summary, and editorial status. Do not fabricate sources or dates.
- AI-generated article/news content must remain draft until editorial approval. No automatic publication by default.
- Never commit API keys, database passwords, tokens, private client data or real progress photos.

## Development status

This repository is being initialized. Implement features iteratively and run type checks, tests, accessibility checks and production builds before deployment. Payment gateway credentials, SMS provider, AI model/API credentials, production database, storage, domain/DNS and verified legal policies are not yet configured.

## Planned stack

- Next.js App Router + TypeScript
- PostgreSQL + Prisma
- Server-side API routes
- Private object storage for sensitive images and purchased files
- Provider adapters for Iranian payment gateways and AI model APIs
- Role-based admin/client access
- Persian RTL and English LTR localization

## Local development

1. Install Node.js LTS.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill local development values.
4. Start PostgreSQL (for example via Docker Compose).
5. Run `npx prisma generate` and database migrations.
6. Run `npm run dev`.

Do not deploy until authentication, payment callbacks, privacy controls, image storage access, backup/restore, rate limiting and production migrations have been tested.
