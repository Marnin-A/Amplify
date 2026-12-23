# UG Market — Phase 0 Local Prototype & Phase 2 Option A Platform

Repository for **UG Market**, a transparent, provenance-backed Nigerian underground music discovery and audience signal platform.

It contains two runnable tracks plus Gate 1 compliance and research deliverables:

1. **Phase 0 Local Prototype (repo root)** — zero-dependency TypeScript + Node.js 22 + SQLite backend (native `--experimental-strip-types`) serving the **UG Market Data Terminal** homepage at `/`, artist application intake at `/apply`, protected admin review console at `/admin`, and a public JSON API backed by **8 clearly labelled synthetic Nigerian underground / Alté demo artists** (`synthetic-demo`, zero real artist metrics).
2. **Phase 2 Option A Platform ([`apps/web/`](apps/web/README.md))** — Next.js 15 + TypeScript 5 + Drizzle ORM + PostgreSQL modular monolith implementing the 25-table domain schema, **UG Signal Score v1.0** (Launch Choice B provisional rules), dual-path rights-gated adapters, Cloudflare R2 private evidence uploads, MFA-enforced admin endpoints, and idempotent outbox worker.

> **Docs & artifacts:**
> - [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md) — three technical options, the artist-value metric model, data rights, common mistakes, security, costs, and the phased roadmap.
> - [`docs/DECISIONS.md`](docs/DECISIONS.md) — locked launch posture (Option A — Lean Launch, Both data paths, Choice B — Provisional public score, EU $0/mo hosting, synthetic seed ruling, brand **UG Market**) and Gate 1 status.
> - [`docs/PHASE_1_2_PLAN.md`](docs/PHASE_1_2_PLAN.md) — concrete Phase 1–2 Option A build plan.
> - [`docs/PRD.md`](docs/PRD.md) — PRD v1.1 (product discovery & gamification baseline).
> - **Gate 1 NDPA 2023 Legal & Rights Drafts:**
>   - [`docs/legal/PRIVACY_NOTICE.md`](docs/legal/PRIVACY_NOTICE.md) — NDPA 2023 s.27 plain-English privacy notice draft (EU hosting, Nigeria–EU transfer safeguards, 72-hour breach notice).
>   - [`docs/legal/DPIA.md`](docs/legal/DPIA.md) — NDPA 2023 s.28 / GAID 2025 Art. 28 Data Privacy Impact Assessment draft.
>   - [`docs/legal/DPO_DESIGNATION.md`](docs/legal/DPO_DESIGNATION.md) — NDPA s.32 DPO appointment template, s.33 DPCO distinction, and DCPMI/CAR compliance tracker.
>   - [`docs/legal/RIGHTS_REGISTER.md`](docs/legal/RIGHTS_REGISTER.md) — Data-rights register v1 governing `MetricAdapter.rights` (`publicDisplay` & `derivativeScore`) across all planned sources.
> - **Infrastructure & Data Research:**
>   - [`docs/HOSTING_FREE_TIER.md`](docs/HOSTING_FREE_TIER.md) — verified EU-pinned strictly-$0/mo hosting analysis (including Railway Free plan constraints and $0→paid upgrade triggers).
>   - [`docs/DATA_SOURCING_RESEARCH.md`](docs/DATA_SOURCING_RESEARCH.md) — ToS-safe $0-to-low-cost data sourcing strategy (artist-consented exports, YouTube Data API v3 quota math, MusicBrainz CC0, zero scraping).
> - **Phase 2 Scaffold & CI:**
>   - [`apps/web/README.md`](apps/web/README.md) — Next.js 15 + TypeScript + Drizzle + PostgreSQL Option A platform guide.
>   - [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — GitHub Actions CI running Phase 0 root tests and Phase 2 `apps/web` install, typecheck, unit tests, and production build.

---

## Quick start (Phase 0 local prototype)

From the repository root:

```bash
npm start
```

Or directly:

```bash
node --disable-warning=ExperimentalWarning --experimental-strip-types server.ts
```

On Windows, you can also double-click `Start Backend.bat`.

Then open:

- Home (UG Market terminal): <http://127.0.0.1:3001>
- Artist application: <http://127.0.0.1:3001/apply>
- Admin review: <http://127.0.0.1:3001/admin>
- API health: <http://127.0.0.1:3001/api/health>

The homepage footer links to Artist intake, Admin and API status. The standalone
single-file demo is preserved at [`demo/index.html`](demo/index.html);
[`scripts/build-terminal.ts`](scripts/build-terminal.ts) (`npm run build:terminal`) converts it into the
CSP-safe homepage assets in `public/`.

To stop the server, press `Ctrl+C` in the terminal window or close the window.

> Requires **Node.js 22.13 or newer** (Node 22 LTS is ideal). If `node` is not
> recognised, install the current Node.js LTS from <https://nodejs.org>.

For the Phase 2 Next.js + Drizzle + PostgreSQL platform, see [`apps/web/README.md`](apps/web/README.md).

---

## The admin token (Phase 0 local backend)

The local Phase 0 admin console is protected by a token (like a password):

- On first start, a random token is generated and saved to
  `data/admin-token.txt`.
- It is also printed in the terminal when the server starts.
- Paste it into the admin page. It is kept in that browser tab only.
- Keep it private. Anyone with the token can review applications.

To rotate the token:

1. Stop the server.
2. Delete `data/admin-token.txt`.
3. Start the server again.

A new token will be generated. You can also set your own token with the
`ADMIN_TOKEN` environment variable before starting the server.

*(Production admin authentication uses cookie sessions, RBAC, and mandatory TOTP MFA in `apps/web/src/lib/auth.ts`.)*

---

## What is included in Phase 0

- **Public homepage (UG Market Data Terminal)** — the full desktop demo, adapted
  and served at `/`. It reads `/api/artists` and `/api/stats` on load, so artists
  approved in the admin console appear automatically.
- **Artist application form** — name, email, Spotify artist link, city, genre,
  socials, bio and an optional self-reported monthly-listener count.
- **Admin review console** — pending, approved and rejected queues, with an
  internal note on every decision.
- **Approve / reject** — approving immediately adds the artist to the public
  API. Rejecting keeps the application and the reason.
- **Public API** — the 8 seeded synthetic demo artists plus approved applications.
- **Honest labels** — seeded demo artists are marked `dataSource: 'synthetic-demo'`
  with `verified: false` and `isSynthetic: true`. Artists added through intake
  are marked `self-reported` (`verified: false`) until evidence is reviewed.
- **SQLite storage** — everything survives a restart.
- **Basic protections** — admin token, input validation, a 64 KB request limit,
  a hidden honeypot field, and a 12-per-hour application limit per device.

The 8 seeded synthetic demo artists total **1,785,400** synthetic demo monthly
listeners with **0** verified artists and **0** verified monthly listeners (all
placeholder figures are explicitly tagged as synthetic demo data).

### Homepage: what is live and what is simulated

| Part of the homepage | Status |
|---|---|
| The 8 seeded artists, listeners, followers, top tracks and growth history | **Synthetic demo placeholders** (`synthetic-demo`, `verified: false`, monogram avatars — zero real artist data) |
| Artists approved through intake | Live from the backend; sorted by monthly listeners; marked **SELF-REPORTED**; no funding values; momentum shown as `—` |
| KPI strip | Live counts from `/api/stats`, strictly separating `0 verified` from `8 synthetic demo` and any `self-reported` intake artists |
| Growth chart, funding chart, compare, radar and label view | Driven by the 8 synthetic demo profiles only (labelled synthetic); intake artists stay out until multi-snapshot history exists |
| Fan level, XP, badges, leaderboard, holdings, watchlist, supporter feed | Simulated demo values |
| Funding raised, shares sold | Simulated demo values for the 8 synthetic demo profiles only; `—` for intake artists |
| Command palette (search) and AI analyst read | Work for every listed artist, including intake artists (intake artists get an honest "self-reported, not yet verified" read) |

No inline scripts, inline styles or inline event handlers remain, so the strict
Content-Security-Policy applies cleanly. Fonts (Inter, JetBrains Mono), Chart.js
4.6.1, monogram artist avatars, and all CSS/JS are served locally. At runtime
the Phase 0 page only permits local assets, `data:`, and the optional demo
referral QR image from `api.qrserver.com`.

---

## What is not included in Phase 0

Phase 0 is deliberately a local prototype. It does **not** include:

- fan accounts or login (deferred to Phase 4 after DPIA sign-off)
- payments, funding, shares or wallets (deferred to Phase 6 after legal opinion)
- live Spotify/Instagram/YouTube data
- email notifications to applicants (implemented in Phase 2 `apps/web/src/worker/index.ts`)
- file uploads (implemented via private Cloudflare R2 signed URLs in `apps/web/src/lib/storage.ts`)
- password/MFA multi-role admin accounts (implemented in `apps/web/src/lib/auth.ts`)
- deployment to the public internet

Payments stay last, after demand and the artist pipeline are proven and legal
counsel has signed off on the structure.

---

## Where the Phase 0 data lives

```text
Amplify/
  data/
    ugmarket.db        the database
    ugmarket.db-wal    SQLite write-ahead log
    ugmarket.db-shm    SQLite shared-memory file
    admin-token.txt    the admin password
```

### Backup

1. Stop the server.
2. Copy the whole `data` folder somewhere safe.

Copy the whole folder, not just `ugmarket.db` — SQLite may still need the `-wal`
file if the server did not shut down cleanly.

### Reset

1. Stop the server.
2. Delete the `data` folder.
3. Start the server again.

This deletes all local applications and re-seeds the 8 synthetic demo artists.
There is no undo.

---

## Phase 0 API

Public:

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | Server check |
| `GET` | `/api/stats` | Honest counts separating verified (`0`), synthetic (`8`), and self-reported totals |
| `GET` | `/api/artists` | All approved artists (`dataSource`, `verified`, `isSynthetic`) |
| `GET` | `/api/artists/:slug` | One artist by slug |
| `POST` | `/api/applications` | Submit an application |

Admin (requires `Authorization: Bearer <token>`):

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/admin/stats` | Application counts |
| `GET` | `/api/admin/applications?status=pending` | List applications |
| `POST` | `/api/admin/applications/:id/approve` | Approve and list |
| `POST` | `/api/admin/applications/:id/reject` | Reject |

Example:

```bat
curl http://127.0.0.1:3001/api/artists

curl -H "Authorization: Bearer YOUR_TOKEN" ^
  http://127.0.0.1:3001/api/admin/applications?status=pending
```

Application body:

```json
{
  "artistName": "Artist Name",
  "email": "artist@example.com",
  "phone": "+234...",
  "city": "Lagos",
  "genre": "Afro-fusion",
  "spotifyUrl": "https://open.spotify.com/artist/…",
  "monthlyListeners": 12345,
  "socials": "@artist",
  "bio": "Short introduction.",
  "consent": true
}
```

Approve / reject body (optional note, max 500 characters):

```json
{ "note": "Checked the Spotify page and contact details." }
```

---

## Security notes

- The Phase 0 server binds to `127.0.0.1` by default, so it is only reachable
  from the local machine. Do not change `HOST` to `0.0.0.0` and expose it to
  the internet without HTTPS and proper authentication.
- The local admin token is a bearer password. Do not put it in screenshots,
  shared links or source control.
- Applications contain personal data (email, phone). Keep the `data` folder
  private and complete the Gate 1 NDPA checklist before collecting real
  applications publicly.
- The built-in rate limit is in memory. It resets when the server restarts and
  is not a substitute for Cloudflare WAF / hosting-level rate limits.
- The Phase 0 homepage is served with a strict Content-Security-Policy:
  scripts, styles, fonts and API calls are limited to `'self'`, and images are
  limited to `'self'`, `data:`, and `api.qrserver.com` (the optional demo
  referral QR code) — zero inline styles/handlers and zero third-party artist
  image requests.
- For production, deploy [`apps/web/`](apps/web/README.md) with PostgreSQL,
  HTTPS, MFA-enforced admin sessions, append-only audit logs, and private
  Cloudflare R2 evidence storage.

---

## Tests

From the repository root, run the full 27-test suite (11 Phase 0 backend/CSP
tests + 16 Phase 2 UG Signal Score, adapter rights-gate, validation, and RBAC/MFA
tests):

```bash
npm test
```

Run each track individually:

```bash
# Phase 0 local backend & CSP tests (11 tests, Node 22 native TS)
node --disable-warning=ExperimentalWarning --experimental-strip-types --test test/api.test.ts

# Phase 2 domain, adapter, validation & auth unit tests (16 tests, Node 22 native TS)
npm --prefix apps/web test
```

The `ExperimentalWarning` about SQLite/strip-types is expected on Node 22 and is
silenced by the npm scripts.

---

## Project structure

```text
Amplify/
  server.ts                    Phase 0 entry point (TypeScript)
  tsconfig.json                strict Node 22 erasable-TS config for root backend/scripts/tests
  src/
    db.ts                      SQLite schema, 8 synthetic demo artists, and queries
    server.ts                  HTTP server, routes, validation, strict CSP, bearer auth
  public/
    index.html                 public homepage (UG Market Data Terminal)
    apply.html                 artist application form
    admin.html                 admin review console
    assets/
      terminal.css, terminal.js, terminal-boot.js   homepage styles and logic (browser static JS)
      fonts.css, fonts/        self-hosted Inter + JetBrains Mono (OFL)
      chart.umd.min.js         Chart.js 4.6.1 (MIT), vendored locally
      styles.css, apply.js, admin.js   intake + admin pages (browser static JS)
  demo/
    index.html                 standalone single-file synthetic shareable demo
  scripts/
    build-terminal.ts          rebuilds public/ homepage assets from demo/index.html
  test/
    api.test.ts                Phase 0 automated API, synthetic hygiene & CSP tests (11)
  apps/
    web/                       Phase 2 Option A Next.js 15 + TypeScript + Drizzle + Postgres
      package.json, tsconfig.json, next.config.ts, drizzle.config.ts, vercel.json, railway.json
      drizzle/0000_init.sql    1:1 PostgreSQL DDL migration for all 25 BLUEPRINT §7.1 tables
      src/db/                  Drizzle schema, pooled EU Postgres client, synthetic seed script
      src/lib/                 UG Signal Score v1.0 (Choice B), adapters, validation, auth/MFA, R2 storage, audit
      src/app/                 Dark minimalist UG Market SSR UI + 15 /api/v1/* Route Handlers
      src/worker/index.ts      idempotent background worker (outbox emails, scoring, retention purge, YouTube)
      tests/                   Phase 2 live Node 22 unit tests (16 tests)
  docs/
    PRD.md                     PRD v1.1 (gamification baseline)
    BLUEPRINT.md               system blueprint and three build options
    DECISIONS.md               active launch decisions and Gate 1 status
    PHASE_1_2_PLAN.md          concrete Phase 1–2 Option A build plan
    HOSTING_FREE_TIER.md       EU strictly-$0/mo hosting plan & Railway Free analysis
    DATA_SOURCING_RESEARCH.md  ToS-safe $0/low-cost data sourcing playbook
    legal/
      PRIVACY_NOTICE.md        NDPA 2023 s.27 plain-English privacy notice draft
      DPIA.md                  NDPA 2023 s.28 / GAID Art. 28 DPIA draft
      DPO_DESIGNATION.md       NDPA s.32 DPO appointment & s.33 DPCO / CAR tracker
      RIGHTS_REGISTER.md       data-rights register v1 (display & derivative gates)
  .github/
    workflows/ci.yml           GitHub Actions CI (Phase 0 tests + Phase 2 typecheck/test/build)
  Start Backend.bat            Windows one-click local launcher
  data/                        created on first Phase 0 run (SQLite DB + token, gitignored)
```

---

## Sensible next steps

1. Close the remaining Gate 1 sign-offs in [`docs/DECISIONS.md`](docs/DECISIONS.md) (entity/DPO placeholders, certified DPO vetting of `docs/legal/DPIA.md`, team ownership).
2. Provision the EU strictly-$0/mo Phase 2 stack from [`docs/HOSTING_FREE_TIER.md`](docs/HOSTING_FREE_TIER.md) (Vercel `fra1` + Neon EU Frankfurt + Cloudflare R2 EU + Resend), run `npm run db:migrate && npm run db:seed`, and perform a backup/restore drill.
3. Onboard the first 20+ Nigerian underground artists with reviewed Grade C exports via `ManualEvidenceAdapter` and collect Wave 2 snapshots &ge;21 days later before Gate 2 activation of Choice B provisional scores.
4. Pursue written public-display and derivative-score licensing before enabling `LicensedProviderAdapter`.
5. Add fan accounts after DPIA sign-off (Phase 4), and leave payments last behind a written legal opinion (Phase 6).
