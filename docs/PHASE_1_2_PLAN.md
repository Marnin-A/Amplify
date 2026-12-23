# UG MARKET — Phase 1–2 Build Plan (Option A: Lean Launch)

Created: 22 December 2026
Reference specs: [`docs/BLUEPRINT.md`](./BLUEPRINT.md) (§§4, 5, 6.2, 7, 8, 11, 14) · [`docs/DECISIONS.md`](./DECISIONS.md)

This document turns the three locked-in launch decisions into an actionable Phase 1–2 build plan (plus the Phase 3 bridge that activates the provisional public score).

---

## Locked Launch Posture

1. **Option A — Lean Launch modular monolith (`BLUEPRINT.md` §6.2)**
   - **Frontend & SSR:** Next.js + TypeScript + React (App Router, server-rendered artist pages for SEO/sharing, PWA offline support).
   - **API:** Next.js route handlers (or a lightweight Fastify service inside the same repository) under `/api/v1` with OpenAPI 3.1 generated from the validation schemas.
   - **Database & Migrations:** Managed PostgreSQL (Neon, Supabase, RDS, or PaaS Postgres) with Drizzle ORM + SQL migrations.
   - **Auth:** Auth.js or managed magic-link auth (`httpOnly` secure session cookies) for web users; mandatory admin MFA.
   - **Files:** S3-compatible object storage (Cloudflare R2, AWS S3, or Backblaze B2) for signed evidence uploads.
   - **Jobs & Email:** Single background worker process from the same codebase backed by an `outbox` table (or platform cron + queue); transactional email via Resend, Postmark, or SES.
   - **Hosting, Edge & Observability:** PaaS deployment (Render, Fly.io, or Railway) behind Cloudflare DNS/WAF/cache; Sentry + uptime checks + structured logs + simple status page.
   - **Planning Cost Band:** \$0–70/month early infrastructure (excluding people, legal/DPO, and data-provider licence fees).

2. **Both Data Paths (`BLUEPRINT.md` §5.3 & §5.6)**
   - **Immediate bootstrap:** Artist-consented first-party evidence (Grade C reviewed exports/screenshots from Spotify for Artists, YouTube Studio, Boomplay, etc.) ingested through `ManualEvidenceAdapter`.
   - **Parallel commercial track:** Pursue a licensed analytics provider (Chartmetric, Soundcharts, or Viberate) with explicit written **public-display** and **derivative-score** rights before turning on `LicensedProviderAdapter`.

3. **Launch Choice B — Provisional Public Score (`BLUEPRINT.md` §4.3 & §4.5)**
   - Keep the score hidden (`score: null`, `status: "insufficient_data"`) until an artist has **≥2 comparable reviewed snapshots at least 21 days apart** and **≥60% pillar weight coverage**.
   - Once eligible on Grade C evidence, render strictly as **`Provisional (self-reported)`** alongside coverage %, source labels, and snapshot dates — **excluded from headline leaderboards** and never presented as a verdict or naira value.
   - Upgrade to the full Grade A/B **UG Signal Score** only after a licensed provider contract with public-display and derivative rights is signed.

---

## Phase 1 — Compliance & Gate 1 Readiness (Weeks 1–2)

No production Phase 2 feature work passes Gate 1 until these deliverables are in place:

- [ ] **Rights register v1:** Inventory every planned metric/source, whether display and derivative rights are granted, and what stays private/admin-only.
- [ ] **Seed snapshot display ruling:** Written decision on whether the manually archived 8-artist Spotify snapshot (3 Dec 2026) may remain publicly visible in production or move to private admin / synthetic marketing data.
- [ ] **NDPA privacy notice draft:** Plain-English notice covering applicant emails/phones, uploaded evidence, fan accounts (future), retention periods, and data-subject rights.
- [ ] **DPIA initiated:** Start the Data Protection Impact Assessment (NDPA s.28) covering artist intake, verification files, cross-border transfers (ss.41–43), and breach response (s.40(2), 72-hour notice).
- [ ] **DPO / DPCO named:** Designate the Data Protection Officer / Data Protection Compliance Organisation (NDPA s.32) and legal counsel.
- [ ] **Hosting region & budget confirmed:** Lock target Postgres/PaaS region, monthly infra ceiling, and one-off compliance/data-pilot budget.
- [ ] **Demo label audit:** Confirm every simulated figure in the current Phase 0 homepage (funding, shares, XP, badges, supporter feed, remote QR) is explicitly labelled or gated off before public hosting.

**Gate 1 Exit Criteria:** Signed decision record, written seed-snapshot ruling, DPIA underway, DPO engaged, hosting region & budget approved.

---

## Phase 2 — Option A Foundation Build (Weeks 3–6)

Each workstream is designed to migrate cleanly from the Phase 0 Node/SQLite intake backend without losing history or provenance.

### 2.1 App Scaffold & Operations
- Initialize the Next.js + TypeScript workspace, Drizzle ORM config, and versioned SQL migrations.
- Set up CI/CD checks (typecheck, lint, unit/integration tests, OpenAPI schema check).
- Provision staging environment matching production config, automated Postgres backups, and perform one end-to-end **restore drill**.
- Expose `/api/v1/health` (readiness + DB connectivity) and configure structured JSON logging with PII redaction.

### 2.2 PostgreSQL Domain Schema (`BLUEPRINT.md` §7.1)
Replace the flat inline metrics model with append-only, provenance-preserving tables:

- **Core identity:** `users`, `artist_members`, `artists` (with `merged_into_id` redirect support), `artist_platform_accounts` (unique `(platform, external_id)`), `applications`.
- **Metrics & evidence:** `metric_sources`, `metric_definitions`, `metric_snapshots` (immutable; stores `period_start`, `period_end`, `observed_at`, `captured_at`, `source_id`, `confidence`, `is_estimate`, `public_display`, `raw_payload_ref`, `ingestion_run_id`, `supersedes_id`), `evidence_files`, `ingestion_runs`, `data_quality_issues`.
- **Scores & disputes:** `score_models` (versioned weights & coverage floor), `artist_scores` (persisted breakdowns + status), `corrections`.
- **Trust & operations:** `audit_logs` (append-only), `consents`, `outbox`, `feature_flags`.

### 2.3 Auth, RBAC & Security Baseline
- Web sessions via secure, `httpOnly`, `SameSite` cookies (magic-link sign-in); short-lived bearer tokens only for trusted server-to-server jobs.
- Enforce role separation (`artist`, `reviewer`, `admin`) and require MFA on all admin/reviewer accounts.
- Write every approval, rejection, verification, merge, and manual snapshot edit to `audit_logs` with before/after snapshots and actor ID.
- Ensure zero PII in URLs, logs, or analytics; pass **OWASP ASVS 5.0 Level 1** self-check before Phase 2 sign-off.

### 2.4 Artist Claim, Evidence Upload & Admin Verification
- `POST /api/v1/artist/claims` — claim an existing artist profile or submit a new one with account-ownership proof.
- `GET /api/v1/artist/me`, `PATCH /api/v1/artist/me` — profile management (changes reviewed before public update).
- `POST /api/v1/artist/evidence` — issue signed R2/S3 upload URL, verify checksum, enforce file type/size limits and `retention_until`.
- Admin console workflows:
  - `GET /api/v1/admin/applications?status=`, `POST /api/v1/admin/applications/:id/approve`, `POST /api/v1/admin/applications/:id/reject`
  - `POST /api/v1/admin/artists/:id/verify-platform`
  - `POST /api/v1/admin/artists/:id/metrics` (creates a new immutable `metric_snapshots` row with Grade C or A confidence, source URL, and date)
  - Reversible decisions via `audit_logs` + `supersedes_id` (no silent row overwrites or deletes).

### 2.5 Public SSR Artist Pages & API v1 Core
- Implement public endpoints:
  - `GET /api/v1/artists` (cursor-paginated, filterable by `city`, `genre`, `band`, `sort`)
  - `GET /api/v1/artists/:slug` (returns honest `status: "insufficient_data"` and `score: null` during Phase 2 while coverage/snapshots are building)
  - `GET /api/v1/artists/:slug/history?metric=&from=&to=`
  - `GET /api/v1/metrics/definitions`
  - `GET /api/v1/data-sources` (live rights & confidence status per source)
- Publish SSR artist profile pages showing source receipts, verification type (identity vs. account ownership vs. metric source vs. financials), snapshot date, and explicit `self-reported` labels.
- Keep simulated Phase 0 funding/XP widgets strictly out of production data views.

### 2.6 Dual-Path Adapter Architecture (`MetricAdapter`)
Define the shared adapter interface from `BLUEPRINT.md` §7.4 so adding a licensed provider later requires zero schema or API redesign:

- **`ManualEvidenceAdapter` (built in Phase 2):** turns admin-reviewed Grade C/A artist uploads into normalised `metric_snapshots`.
- **`LicensedProviderAdapter` (interface & feature-flag stub in Phase 2):** gated by `rights.publicDisplay` and `rights.derivativeScore` flags; activates only after written contract approval (Phase 5).
- **`YouTubeAdapter` / `InstagramAdapter` (stubbed for Phase 3):** official APIs for claimed/professional accounts once terms and quotas are reviewed.

**Phase 2 Exit Criteria:**
- ≥20 artists onboarded with documented provenance
- Clean staging demo with SSR artist pages & receipts
- OWASP ASVS 5.0 L1 self-check passed
- Database backup & restore drill passed
- Basic accessibility audit passed; zero PII in logs
- Public scores remain hidden (`insufficient_data`) and fan accounts remain deferred

---

## Phase 3 Bridge — Activating Choice B Provisional Scores (Weeks 7–10, Gate 2)

- Collect a **second comparable snapshot wave** (≥21 days after Wave 1) so momentum is measured on real same-source deltas.
- Run `ug-signal-v1.0` in dry-run mode (cohort percentiles, `log1p`, 5th/95th winsorisation, 35% audience / 25% engagement / 25% momentum / 15% discovery, 60% coverage floor).
- Backtest weights to confirm the formula does not merely reward already-famous artists.
- Independently reproduce **5 artist scores** from raw `metric_snapshots` inputs.
- Launch `GET /api/v1/methodology`, `POST /api/v1/artist/corrections`, opt-out flow, and anomaly flags.
- **Gate 2 Activation:** Flip the `feature_flags` toggle to show **`Provisional (self-reported)`** scores only for artists with ≥2 comparable snapshots (≥21 days apart) and ≥60% coverage — kept off headline leaderboards until licensed Grade A/B data and rights are signed (Phase 5).

---

## Gate 1 Input Status

1. **Hosting region** — **Confirmed:** EU region, strictly free plans for now (\$0/month ceiling). See [`docs/HOSTING_FREE_TIER.md`](./HOSTING_FREE_TIER.md).
2. **DPO / DPCO & legal contact** — **Drafted (pending execution):** [`docs/legal/DPO_DESIGNATION.md`](./legal/DPO_DESIGNATION.md) created; Legal Co-founder serves as interim DPO lead subject to GAID Art. 11(8) review prior to scaling.
3. **Budget ceilings** — **Confirmed:** Strictly free tiers (\$0/month infra) for launch.
4. **Team ownership** — **Confirmed (Two founders: 1 Dev, 1 Legal):**
   - **Dev Co-founder:** Builder Lead & Operations / Incident Tech Lead (code reviews, deployments, security baseline, backups, technical breach containment).
   - **Legal Co-founder:** Legal & Privacy Lead (NDPA compliance, interim DPO lead, rights register, Artist-Review Compliance Lead; both founders share MFA-protected intake review oversight).
5. **Seed-snapshot ruling** — **Confirmed:** Use synthetic demo data publicly for now; low/no-cost sourcing roadmap in [`docs/DATA_SOURCING_RESEARCH.md`](./DATA_SOURCING_RESEARCH.md).
6. **Public brand & domain** — **Brand confirmed:** **UG Market** (`Marnin-A/Amplify`); production domain pending DNS cutover.
