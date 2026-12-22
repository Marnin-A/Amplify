# UG MARKET — Architecture & Launch Decisions

Last updated: 22 December 2026

This document tracks the active product, architecture, and launch-gate decisions for **UG MARKET** in the `Marnin-A/Amplify` repository. For full technical context and rationale, see [`docs/BLUEPRINT.md`](./BLUEPRINT.md). For the concrete execution roadmap matching these choices, see [`docs/PHASE_1_2_PLAN.md`](./PHASE_1_2_PLAN.md). For original product discovery and gamification requirements, see [`docs/PRD.md`](./PRD.md).

---

## Core Launch Decisions

| # | Decision | Status | Selection / Summary |
|---|---|---|---|
| **1** | **Technical option** | **Decided** | **Option A — Lean Launch**: Next.js modular monolith + PostgreSQL + background worker on a PaaS (\$0–70/month early infrastructure band, excluding people, legal, and data-provider licence costs). |
| **2** | **Launch data path** | **Decided** | **Both**: bootstrap immediately with artist-consented first-party evidence (Grade C reviewed uploads) while pursuing a licensed data provider (Chartmetric, Soundcharts, or Viberate) with written public-display and derivative rights per [`BLUEPRINT.md` §5.3 & §5.6](./BLUEPRINT.md). |
| **3** | **Public score at launch** | **Decided** | **Option B — Provisional only**: Display a clearly labelled "Provisional (self-reported)" UG Signal Score only once an artist has ≥2 comparable reviewed snapshots (≥21 days apart) and ≥60% pillar coverage (excluded from headline leaderboards and never presented as a verdict). Upgrade to the full verified score only once a licensed data provider contract with public-display and derivative rights is signed. |

---

## Remaining Phase 1 Gate Items

Per [`BLUEPRINT.md` §14–15](./BLUEPRINT.md), the following items remain open before entering Phase 2/production launch:

- **Hosting region & compliance contacts:** Confirm where production data will reside and designate the DPO/DPCO and legal counsel for the NDPA DPIA.
- **Budget:** Set the monthly infrastructure ceiling and one-off budget for DPIA, DPO, legal opinion, and data-provider pilot/licensing.
- **Team ownership:** Assign builder, artist-review admin, and operations/incident owner.
- **Written ruling on seed snapshot display:** Confirm rights/display handling for the 8-artist manually archived Spotify snapshot (3 Dec 2026).
- **Public brand & domain:** Confirm launch brand name (`UG MARKET` / `Amplify`) and production domain.

---

## Repository Layout

```text
Amplify/
  server.js                  entry point for Phase 0/1 local Node.js backend
  src/
    db.js                    SQLite schema, 8-artist seed snapshot, and queries
    server.js                HTTP server, routes, validation, CSP, bearer auth
  public/
    index.html               connected UG MARKET Data Terminal homepage (generated)
    apply.html               artist application form
    admin.html               protected admin review console
    favicon.svg              site icon
    assets/
      terminal.css           generated homepage styles
      terminal.js            generated homepage logic (live API merge)
      terminal-boot.js       generated failsafe boot script
      chart.umd.min.js       Chart.js 4.6.1 (MIT), vendored locally
      fonts.css              @font-face declarations for self-hosted fonts
      fonts/                 Inter + JetBrains Mono variable WOFF2 (SIL OFL 1.1)
      styles.css             intake and admin styles
      apply.js               intake form logic
      admin.js               admin console logic
  demo/
    index.html               standalone single-file shareable demo (source for build script)
  scripts/
    build-terminal.js        reproducible build step from demo/index.html -> public/
  test/
    api.test.js              11 automated API, validation, auth, and CSP tests
  docs/
    PRD.md                   PRD v1.1 (gamification update; historical baseline)
    BLUEPRINT.md             17-section system architecture, scoring, rights & roadmap
    DECISIONS.md             this file (active decisions and gate status)
    PHASE_1_2_PLAN.md        concrete Phase 1–2 Option A build plan
  Start Backend.bat          Windows one-click local launcher
  package.json               Node >=22.13 scripts (start, test)
  README.md                  quick start, API reference, and security notes
```
