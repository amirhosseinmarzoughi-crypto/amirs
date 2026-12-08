# TANORA — Health · Nutrition · Science

**CHANGE WITH SCIENCE.**

TANORA is a bilingual Persian/English nutrition and fitness platform for the Iranian market.

## Current repository contents
This is the first committed application scaffold: Next.js App Router, TypeScript, responsive brand styling, a landing page, and initial route scaffolds for programs, tools, consultation, TANORA AI, science articles, newsroom and policies.

It is **not yet a complete production platform**. Authentication, database persistence, private photo storage, payment integrations, AI provider integration, editorial CMS, automatic news ingestion, downloadable paid programs, admin roles and production deployment remain to be implemented and tested.

## Brand
- Forest Green #243A30
- Warm Ivory #F2EFE6
- Sage Green #A9B8A8
- Muted Bronze #B68A63
- Charcoal #252A27
- Persian: Peyda headings, Vazirmatn body
- English: Manrope headings, Inter body
- Slogan: CHANGE WITH SCIENCE.

## Owner requirements
See [TANORA-OWNER-BRIEF.md](./TANORA-OWNER-BRIEF.md) for the agreed scope and constraints.

## Run locally
1. Install Node.js LTS.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Run `npm run dev`.
5. Open http://localhost:3000.

The production deployment must not be enabled until server-side authorization, private file access, payment callbacks, age/guardian consent, database migrations, rate limiting, backups and privacy controls are tested.

Never commit credentials, tokens, private client information or progress photos.
