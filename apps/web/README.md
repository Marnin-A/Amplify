# UG MARKET — Phase 2 Web Platform (Option A: Lean Launch)

Next.js 15 + TypeScript 5 + Drizzle ORM + PostgreSQL modular monolith implementing the architecture, data model, rights gates, and **UG Signal Score v1.0** engine specified in [`docs/BLUEPRINT.md`](../../docs/BLUEPRINT.md) and [`docs/PHASE_1_2_PLAN.md`](../../docs/PHASE_1_2_PLAN.md).

## Architecture Summary

- **Frontend & API:** Next.js 15 App Router (SSR public artist pages + `/api/v1/*` JSON Route Handlers).
- **Database:** PostgreSQL with Drizzle ORM (`src/db/schema.ts`) and 1:1 SQL DDL migration (`drizzle/0000_init.sql`) covering all 25 tables in `BLUEPRINT.md` §7.1.
- **Core Domain Logic (Zero-Dependency TypeScript):**
  - `src/lib/signal-score.ts` — UG Signal Score v1.0 (`log1p`, 5th/95th winsorisation, cohort percentiles, 35/25/25/15 pillar weights, 60% coverage floor, missing != 0, **Launch Choice B** provisional enforcement).
  - `src/lib/adapters/*` — `ManualEvidenceAdapter`, `YouTubeAdapter`, and contract-gated `LicensedProviderAdapter`.
  - `src/lib/validation.ts` — Strict boundary validators, Spotify/YouTube URL parsers, evidence upload guardrails, and recursive PII log redaction.
- **Background Worker:** `src/worker/index.ts` (idempotent outbox processor runnable as a standalone worker or via `GET /api/v1/worker/tick`).

## Strictly-$0/mo EU Deployment Stack

1. **Web & API Hosting:** Vercel Hobby pinned to EU Frankfurt (`fra1`) via `vercel.json` (includes a daily cron trigger to `/api/v1/worker/tick` guarded by `CRON_SECRET`).
2. **Database:** Neon Free or Supabase Free PostgreSQL in EU Frankfurt (`eu-central-1`).
3. **Private Evidence Storage:** Cloudflare R2 (EU jurisdiction, 10 GB free) with short-lived presigned URLs (`src/lib/storage.ts`).
4. **Transactional Email:** Resend Free tier (3,000 emails/month).
5. **Future Paid Upgrade:** `railway.json` is pre-configured for upgrading to a persistent web + worker deployment on Railway Hobby in **EU Amsterdam (`europe-west4`)** once traffic or job volume warrants it (Railway's Free plan does not allow EU region pinning, custom container domains, or cron jobs).

## Quick Start

```bash
cd apps/web
cp .env.example .env.local
npm install

# Run zero-dependency domain & adapter unit tests directly on Node 22+
npm test

# Typecheck & build
npm run typecheck
npm run build

# When DATABASE_URL is configured:
npm run db:migrate
npm run db:seed

# Local dev server (falls back cleanly to clearly-labelled synthetic demo data if DATABASE_URL is unset)
npm run dev
```

## Launch Choice B & Data-Rights Posture

- **No real artist metrics in seed data:** `src/lib/synthetic-data.ts` contains strictly synthetic placeholder Nigerian underground artists (`isSynthetic: true`, `dataSource: 'synthetic-demo'`).
- **Choice B Provisional Score:**
  - Grade D observations are always excluded.
  - Any metric with `publicDisplay !== 'allowed'` is excluded from public display and public scoring.
  - Coverage below `60%` OR fewer than `2` comparable reviewed snapshots at least `21` days apart returns `score: null` and `status: "insufficient_data"`.
  - Reviewed Grade C (self-reported) evidence meeting the coverage and 21-day rules returns `status: "provisional"`, `isSelfReported: true`, and `leaderboardEligible: false`.
  - Only Grade A/B evidence with `publicDisplay === "allowed"` and `>= 2` comparable snapshots `>= 21` days apart produces `status: "verified"` and `leaderboardEligible: true`.
- **Feature Flag Gate:** `provisional_public_score` defaults to `false` until Gate 2 sign-off.
