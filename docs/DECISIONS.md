# UG Market — Architecture & Launch Decisions

Last updated: 23 December 2026

This document tracks the active product, architecture, compliance, and launch-gate decisions for **UG Market** in the `Marnin-A/Amplify` repository. For full technical context and rationale, see [`docs/BLUEPRINT.md`](./BLUEPRINT.md). For the concrete execution roadmap matching these choices, see [`docs/PHASE_1_2_PLAN.md`](./PHASE_1_2_PLAN.md). For Gate 1 legal and NDPA 2023 compliance drafts, see [`docs/legal/PRIVACY_NOTICE.md`](./legal/PRIVACY_NOTICE.md), [`docs/legal/DPIA.md`](./legal/DPIA.md), [`docs/legal/DPO_DESIGNATION.md`](./legal/DPO_DESIGNATION.md), and [`docs/legal/RIGHTS_REGISTER.md`](./legal/RIGHTS_REGISTER.md). For original product discovery and gamification requirements, see [`docs/PRD.md`](./PRD.md).

---

## Core Launch & Gate 1 Decisions

| # | Decision | Status | Selection / Summary |
|---|---|---|---|
| **1** | **Technical option** | **Decided** | **Option A — Lean Launch**: Next.js + TypeScript modular monolith + Drizzle ORM + Managed PostgreSQL + private object storage + lightweight background worker/cron (`BLUEPRINT.md` §6.2; initial planning band \$0–70/month, locked to strictly free tiers for launch per Item 4). |
| **2** | **Launch data path** | **Decided** | **Both**: bootstrap immediately with artist-consented first-party evidence (Grade C/A reviewed uploads via `ManualEvidenceAdapter`) plus low/no-cost official APIs cleared in [`docs/legal/RIGHTS_REGISTER.md`](./legal/RIGHTS_REGISTER.md), while pursuing a commercial licensed data provider (Chartmetric, Soundcharts, or Viberate) with written public-display and derivative rights later (`BLUEPRINT.md` §5.3 & §5.6). |
| **3** | **Public score at launch** | **Decided** | **Choice B — Provisional only**: Keep the UG Signal Score hidden (`score: null`, `status: "insufficient_data"`) until an artist has ≥ 2 comparable reviewed snapshots (≥ 21 days apart) and ≥ 60% pillar coverage. Display eligible Grade C scores strictly as **"Provisional (self-reported)"** (excluded from headline leaderboards and never presented as a verdict or naira valuation). Upgrade to the full verified score only after a licensed provider contract with public-display and derivative rights is signed. |
| **4** | **Hosting region & infrastructure budget** | **Decided** | **EU region, strictly free plans for now (\$0/month infrastructure ceiling).** Because Railway Free does not allow EU region pinning, the EU-pinned strictly-free stack uses EU Frankfurt/Ireland regions across **Neon/Supabase** (PostgreSQL) + **Cloudflare R2** (EU jurisdiction pinning) + **Vercel / Cloudflare** (EU compute & edge WAF) + **Resend** (transactional email, EU routing verified prior to prod). |
| **5** | **Seed-snapshot display ruling** | **Decided** | **Use synthetic data for now.** No third-party Spotify snapshot (including the manually archived 8-artist 3 Dec 2026 snapshot) is displayed publicly in production. Public demo views use clearly labelled synthetic Nigerian underground demo fixtures until artist-consented or licensed records are onboarded (recorded in [`docs/legal/RIGHTS_REGISTER.md`](./legal/RIGHTS_REGISTER.md)). |
| **6** | **Public brand** | **Decided** | **UG Market** (repository remains `Marnin-A/Amplify`; production domain to be confirmed prior to public DNS cutover). |
| **7** | **Gate 1 NDPA 2023 compliance package** | **Drafted (Pending Sign-Off)** | Draft compliance artifacts created under `docs/legal/` with bracketed entity/DPO placeholders for founder/counsel review: [`PRIVACY_NOTICE.md`](./legal/PRIVACY_NOTICE.md) (NDPA s.27), [`DPIA.md`](./legal/DPIA.md) (NDPA s.28 / GAID Art. 28), [`DPO_DESIGNATION.md`](./legal/DPO_DESIGNATION.md) (NDPA ss.32–33 / GAID Art. 9), and [`RIGHTS_REGISTER.md`](./legal/RIGHTS_REGISTER.md). |
| **8** | **Team ownership** | **Decided** | **Two founders (1 Dev, 1 Legal):** **Dev Co-founder** = **Builder Lead** & **Operations / Incident Tech Lead** (code reviews, deployments, security baseline, backup/restore drills, technical breach containment); **Legal Co-founder** = **Legal & Privacy Lead** (NDPA compliance, interim DPO lead subject to GAID Art. 11(8) conflict-of-interest review prior to scaling, rights register, and Artist-Review Compliance Lead). Both founders share MFA-protected artist intake review oversight. |

---

## Remaining Phase 1 Gate Items

Per [`BLUEPRINT.md` §14–15](./BLUEPRINT.md), the following items remain open before entering Phase 2 production launch with real personal data:

- **Legal review & sign-off on `docs/legal/*` drafts:** Complete bracketed placeholders (`[LEGAL ENTITY NAME]`, `[CAC NUMBER]`, `[REGISTERED OFFICE ADDRESS]`, `[DEV CO-FOUNDER FULL NAME]`, `[LEGAL CO-FOUNDER FULL NAME]`, `[DPO EMAIL]`, etc.), execute [`docs/legal/DPO_DESIGNATION.md`](./legal/DPO_DESIGNATION.md), document GAID Schedule 7 DCPMI tier / NDPC registration timing, execute NDPA s.29(2) vendor DPAs for the EU free-tier stack, and obtain NDPC-certified DPO vetting/sign-off on [`docs/legal/DPIA.md`](./legal/DPIA.md) before Gate 2 provisional scoring and Gate 3 fan accounts.
- **Production domain & demo label verification:** Confirm primary launch domain for **UG Market** and verify zero archived third-party Spotify snapshot data or unlabelled simulated figures appear on public production views.
- **One-off compliance & future data-pilot budget:** Confirm non-infrastructure budget envelope for NDPC registration / licensed DPCO Compliance Audit Return (once DCPMI thresholds apply) and any future commercial data-provider pilot after contract review.

---

## Repository Layout

```text
Amplify/
  server.ts                        entry point for Phase 0/1 local Node.js TypeScript backend
  tsconfig.json                    strict Node 22 erasable-TS config for root backend/scripts/tests
  src/
    db.ts                          SQLite schema, synthetic demo seed roster, and queries
    server.ts                      HTTP server, routes, validation, CSP, bearer auth
  public/
    index.html                     connected UG Market Data Terminal homepage (generated)
    apply.html                     artist application form
    admin.html                     protected admin review console
    favicon.svg                    site icon
    assets/
      terminal.css                 generated homepage styles
      terminal.js                  generated homepage logic (live API merge)
      terminal-boot.js             generated failsafe boot script
      chart.umd.min.js             Chart.js 4.6.1 (MIT), vendored locally
      fonts.css                    @font-face declarations for self-hosted fonts
      fonts/                       Inter + JetBrains Mono variable WOFF2 (SIL OFL 1.1)
      styles.css                   intake and admin styles
      apply.js                     intake form logic (browser static JS)
      admin.js                     admin console logic (browser static JS)
  demo/
    index.html                     standalone single-file shareable demo (source for build script)
  scripts/
    build-terminal.ts              reproducible build step from demo/index.html -> public/
  test/
    api.test.ts                    11 automated API, validation, auth, and CSP tests
  apps/
    web/                           Phase 2 Option A Next.js 15 + TypeScript 5 + Drizzle + Postgres
  docs/
    PRD.md                         PRD v1.1 (gamification update; historical baseline)
    BLUEPRINT.md                   17-section system architecture, scoring, rights & roadmap
    DECISIONS.md                   this file (active decisions and Gate 1 status)
    PHASE_1_2_PLAN.md              concrete Phase 1–2 Option A build plan
    legal/
      PRIVACY_NOTICE.md            NDPA 2023 s.27 plain-English privacy notice draft
      DPIA.md                      NDPA 2023 s.28 / GAID Art. 28 DPIA draft & risk register
      DPO_DESIGNATION.md           NDPA ss.32–33 DPO template & GAID Art. 9 / DPCO CAR checklist
      RIGHTS_REGISTER.md           Rights Register v1 (sources, MetricAdapter gates & seed ruling)
  Start Backend.bat                Windows one-click local launcher
  package.json                     Node >=22.13 ESM scripts (start, build:terminal, test)
  README.md                        quick start, API reference, and security notes
```
