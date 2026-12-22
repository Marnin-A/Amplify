# UG MARKET — Phase 1 Backend + Public Homepage

A small, working backend for UG MARKET with the full UG MARKET Data Terminal
served as its public homepage. It handles four things:

1. The **public homepage** at `/` shows the UG MARKET Data Terminal, fed live by the backend.
2. Artists apply through a public form.
3. The team reviews applications in a protected admin console.
4. Approved artists appear in the public JSON API **and** on the homepage.

It also ships with the 8 verified artists from the demo, stored in a local
SQLite database. No accounts, paid services or `npm install` are required.

> **Docs & artifacts:**
> - [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md) — three technical options, the artist-value metric model, data rights, common mistakes, security, costs, and the phased roadmap.
> - [`docs/DECISIONS.md`](docs/DECISIONS.md) — all three core launch choices locked in (Option A — Lean Launch, Both data paths, Choice B — Provisional public score) and Gate 1 status.
> - [`docs/PHASE_1_2_PLAN.md`](docs/PHASE_1_2_PLAN.md) — concrete Phase 1–2 Option A build plan.
> - [`docs/PRD.md`](docs/PRD.md) — PRD v1.1 (product discovery & gamification baseline).

---

## Quick start

From the repository root:

```bash
npm start
```

Or directly:

```bash
node --disable-warning=ExperimentalWarning server.js
```

On Windows, you can also double-click `Start Backend.bat`.

Then open:

- Home (UG MARKET terminal): <http://127.0.0.1:3001>
- Artist application: <http://127.0.0.1:3001/apply>
- Admin review: <http://127.0.0.1:3001/admin>
- API health: <http://127.0.0.1:3001/api/health>

The homepage footer links to Artist intake, Admin and API status. The standalone
single-file demo is preserved untouched at [`demo/index.html`](demo/index.html);
[`scripts/build-terminal.js`](scripts/build-terminal.js) converts it into the
CSP-safe homepage assets in `public/`.

To stop the server, press `Ctrl+C` in the terminal window or close the window.

> Requires **Node.js 22.13 or newer** (Node 22 LTS is ideal). If `node` is not
> recognised, install the current Node.js LTS from <https://nodejs.org>.

---

## The admin token

The admin console is protected by a token (like a password).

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

---

## What is included

- **Public homepage (UG MARKET Data Terminal)** — the full desktop demo, adapted
  and served at `/`. It reads `/api/artists` and `/api/stats` on load, so artists
  approved in the admin console appear automatically.
- **Artist application form** — name, email, Spotify artist link, city, genre,
  socials, bio and an optional self-reported monthly-listener count.
- **Admin review console** — pending, approved and rejected queues, with an
  internal note on every decision.
- **Approve / reject** — approving immediately adds the artist to the public
  API. Rejecting keeps the application and the reason.
- **Public API** — the 8 seeded artists plus approved applications.
- **Honest labels** — seeded artists are marked `spotify-snapshot` (3 Dec 2026).
  Artists added through intake are marked `self-reported` until someone verifies
  their numbers. The API exposes `verified: true/false`.
- **SQLite storage** — everything survives a restart.
- **Basic protections** — admin token, input validation, a 64 KB request limit,
  a hidden honeypot field, and a 12-per-hour application limit per device.

The 8 seeded artists and their totals match the demo: **4,253,039** verified
monthly listeners as of **3 December 2026**.

### Homepage: what is live and what is simulated

| Part of the homepage | Status |
|---|---|
| The 8 seeded artists, listeners, followers, top tracks and growth history | Verified Spotify snapshot, 3 Dec 2026 |
| Artists approved through intake | Live from the backend; sorted by monthly listeners; marked **SELF-REPORTED**; no funding values; momentum shown as `—` |
| KPI strip | Artist count and verified listener total come from the backend; when self-reported artists exist the label reads e.g. `8 verified · 1 self-reported` |
| Growth chart, funding chart, compare, radar and label view | Computed from the 8 verified snapshot artists only. Compare, radar and label view need multi-snapshot history, so intake artists are left out until verified snapshots exist |
| Fan level, XP, badges, leaderboard, holdings, watchlist, supporter feed | Simulated demo values |
| Funding raised, shares sold | Simulated demo values for the 8 seeded artists only; `—` for intake artists |
| Command palette (search) and AI analyst read | Work for every listed artist, including intake artists (intake artists get an honest "self-reported, not yet verified" read) |

No inline scripts, inline styles or inline event handlers remain, so the strict
Content-Security-Policy still applies. Fonts (Inter, JetBrains Mono), Chart.js
4.6.1 and all CSS/JS are served locally. At runtime the page only requests
Spotify artist images from `i.scdn.co` and the referral QR image from
`api.qrserver.com`.

---

## What is not included yet

This is deliberately a Phase 1 build. It does **not** include:

- fan accounts or login
- payments, funding, shares or wallets
- live Spotify/Instagram/YouTube data
- email notifications to applicants
- file uploads (artist photos, contracts)
- password-based admin accounts or multiple team roles
- deployment to the public internet

Payments should stay last, after the demand and artist pipeline are proven and
your lawyer has signed off on the structure.

---

## Where the data lives

```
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

This deletes all applications and re-seeds the 8 verified artists. There is no
undo.

---

## API

Public:

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | Server check |
| `GET` | `/api/stats` | Artist count and listener totals |
| `GET` | `/api/artists` | All approved artists |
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

- The server binds to `127.0.0.1` by default, so it is only reachable from this
  computer. Do not change `HOST` to `0.0.0.0` and expose it to the internet
  without HTTPS and proper authentication.
- The admin token is a bearer password. Do not put it in screenshots, shared
  links or source control.
- Applications contain personal data (email, phone). Keep the `data` folder
  private and add a privacy policy before collecting real applications publicly.
- The built-in rate limit is in memory. It resets when the server restarts and
  is not a substitute for a real firewall or hosting-level protection.
- The homepage is served with a strict Content-Security-Policy: scripts, styles,
  fonts and API calls are limited to this server, and images are limited to this
  server, `data:`, `i.scdn.co` (Spotify artist photos) and `api.qrserver.com`
  (the demo referral QR code). Replace the remote QR with a locally generated
  code before launch if you want zero third-party image requests.
- For production, move to a hosted database with real user accounts, HTTPS,
  backups, audit logs and role-based access.

---

## Tests

From the repository root:

```bash
npm test
```

(or `node --test` directly)

The suite covers the seeded data, validation, admin authentication, approval,
rejection, duplicate protection, the honeypot, static pages, homepage assets
and security headers (including the Content-Security-Policy).

The `ExperimentalWarning` about SQLite is expected on Node 22. `npm start`,
`npm test`, and `Start Backend.bat` hide that one warning; it is not an error.

---

## Project structure

```
Amplify/
  server.js              entry point
  src/
    db.js                SQLite schema, seed data and queries
    server.js            HTTP server, routes, validation, auth
  public/
    index.html           public homepage (UG MARKET Data Terminal)
    apply.html           artist application form
    admin.html           admin review console
    assets/
      terminal.css, terminal.js, terminal-boot.js   homepage styles and logic
      fonts.css, fonts/    self-hosted Inter + JetBrains Mono (OFL)
      chart.umd.min.js     Chart.js 4.6.1 (MIT), vendored locally
      styles.css, apply.js, admin.js   intake + admin pages
  demo/
    index.html           standalone single-file shareable demo
  scripts/
    build-terminal.js    rebuilds public/ homepage assets from demo/index.html
  test/
    api.test.js          automated API tests
  docs/
    PRD.md               PRD v1.1 (gamification baseline)
    BLUEPRINT.md         system blueprint and three build options
    DECISIONS.md         active launch decisions and gate status
    PHASE_1_2_PLAN.md    concrete Phase 1–2 Option A build plan
  Start Backend.bat      Windows one-click start
  data/                  created on first run (database + token, gitignored)
```

---

## Sensible next steps

1. Close the remaining Gate 1 inputs in [`docs/DECISIONS.md`](docs/DECISIONS.md) and execute [`docs/PHASE_1_2_PLAN.md`](docs/PHASE_1_2_PLAN.md).
2. Run a handful of real artists through intake and review.
3. Add a “verify metrics” action so an admin can replace self-reported numbers
   with a dated, sourced snapshot.
4. Audit the homepage's remaining demo layer (simulated funding, shares, fan XP
   and the remote QR image) before exposing it publicly.
5. Deploy the backend with HTTPS and real admin accounts.
6. Add fan accounts, then payments last.
