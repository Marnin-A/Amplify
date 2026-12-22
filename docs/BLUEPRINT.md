# UG MARKET — System Blueprint & Three Build Options

**Version:** 1.0  
**Date:** 22 December 2026  
**Status:** Decision draft  
**Audience:** Founder, product/engineering team, designer, and later the lawyer/accountant  
**Scope:** Phase 2 onward. Phase 1 (local artist intake, admin review, public API) already exists.

**Contents**

- [0. Read this first](#0-read-this-first)
- [1. The decision in one page](#1-the-decision-in-one-page)
- [2. What already exists](#2-what-already-exists)
- [3. What the platform must do](#3-what-the-platform-must-do)
- [4. The artist-value model](#4-the-artist-value-model)
- [5. Data rights: the gate that decides what can be public](#5-data-rights-the-gate-that-decides-what-can-be-public)
- [6. Three technical options](#6-three-technical-options)
- [7. Domain model and data flow](#7-domain-model-and-data-flow)
- [8. API contract](#8-api-contract)
- [9. UX and “creature comforts”](#9-ux-and-creature-comforts)
- [10. Common mistakes to design out](#10-common-mistakes-to-design-out)
- [11. Security, privacy and trust](#11-security-privacy-and-trust)
- [12. Deployment and operations](#12-deployment-and-operations)
- [13. Cost plan](#13-cost-plan)
- [14. Roadmap and exit criteria](#14-roadmap-and-exit-criteria)
- [15. Decisions needed from you](#15-decisions-needed-from-you)
- [16. Sources](#16-sources)
- [17. Glossary (plain English)](#17-glossary-plain-english)

---

## 0. Read this first

### The one-sentence recommendation

**Build Option A — a Lean Launch modular monolith — first. Keep artist scores private or clearly “provisional” until the data rights and at least two comparable snapshots are in place. Add fan accounts after the data receipts are trustworthy. Leave payments last.**

### Three truths this blueprint is built on

1. **Public metrics are not a valuation.** Monthly listeners, followers and views are evidence of attention. They are not revenue, profit, rights ownership or a defensible naira value.
2. **Data rights are a gate.** Spotify’s developer policy restricts creating derived listenership metrics and benchmarking from Spotify content. Chartmetric and Soundcharts restrict copying, redistribution and public exploitation under their standard terms. A public score built on those feeds needs **written permission**, not just an API key.
3. **The current eight-artist snapshot is one point in time.** It is useful and real, but it cannot produce a trend, a momentum score or a monetary valuation by itself.

### What this document gives you

- Three genuinely different technical options, with a recommendation.
- A transparent artist-value model that separates **audience signal**, **commercial value** and **fan gamification**.
- The exact data-source limits that shaped the design.
- A target data model, API, ingestion pipeline and security model.
- The “creature comforts” that make the product pleasant to use.
- A common-mistakes checklist so the platform does not repeat the industry’s usual errors.
- A phased roadmap with exit criteria.

> **Plain English:** this is the architectural and measurement plan. It is not legal advice, an investment valuation, or a promise that any artist is worth a particular amount.

---

## 1. The decision in one page

### Option A — Lean Launch (recommended)

A single TypeScript/Next.js application, one PostgreSQL database, object storage, managed authentication, and one small background worker, deployed on a platform-as-a-service.

- **Best for:** launching in weeks, a small team, Nigeria-first, cost control, SEO-friendly artist pages.
- **Trade-off:** a deliberate scale ceiling. You split services later, when real usage demands it.
- **Closest to today:** yes. The current Node/SQLite backend can migrate into it without throwing away the domain logic.

### Option B — Managed Serverless / BaaS

Next.js on Vercel, Supabase for Postgres/auth/storage, and a durable job service such as Inngest or Trigger.dev.

- **Best for:** a frontend-heavy team that wants the least server maintenance and the fastest path to a polished PWA.
- **Trade-off:** more vendors, usage-based costs, row-level-security complexity, and vendor lock-in.
- **Closest to today:** no, but the API and data model can be reused.

### Option C — Scale-Ready Container Platform

A separate Next.js frontend, containerised API, managed PostgreSQL, Redis, worker containers, object storage, and full observability.

- **Best for:** traction, enterprise contracts, heavy ingestion, data-residency requirements, or a team with DevOps support.
- **Trade-off:** highest cost and operational burden. Overkill before product-market fit.
- **Closest to today:** no, but it is the natural later migration from Option A.

### Recommendation

**Choose A now.** It is the smallest system that can be run properly. It preserves the current code’s strengths, gives you room to learn what fans actually use, and does not lock you into a serverless vendor before the product is proven. Move to C when the trigger points in §6.6 are met. Choose B instead only if you have a frontend-heavy team and no one who wants to operate a worker.

### The three things you must decide before code

1. **Which option:** A, B or C.
2. **Which data path:** licensed provider, artist-consented first-party evidence, or private/admin-only scoring first.
3. **Whether the public launch shows a score at all,** or only verified artist profiles with source receipts until the data rights are signed.

---

## 2. What already exists

### Phase 1 — built and tested

A local backend at `ug-market-backend/` with:

- Artist application form at `/apply`.
- Admin review console at `/admin`.
- Public JSON API: `/api/health`, `/api/stats`, `/api/artists`, `/api/artists/:slug`, `/api/applications`.
- SQLite persistence, validation, duplicate protection, honeypot, rate limiting, admin bearer token.
- Eight seeded artists from the 3 December 2026 snapshot.
- Eleven automated tests passing, plus a full browser flow test.

### What is real

- The eight artists, their Spotify IDs, monthly listeners, followers and top-track stream counts are from a **manually archived public-page snapshot dated 3 December 2026**.
- The total **4,253,039 monthly listeners** is the sum of those eight artist-level figures.
- The total **477,886 followers** is also a sum.
- The snapshot is labelled `spotify-snapshot` in the backend.

### What is simulated or not built

- The demo’s funding, shares sold and support activity are **simulated demo values**.
- There is no live Spotify/Instagram/YouTube ingestion.
- There are no fan accounts, watchlists, badges or leaderboards backed by real users.
- There are no payments, wallets, shares or funding.
- The admin token is a local-development bearer password, not production authentication.
- **Updated 22 Dec 2026:** the full desktop demo is now connected and served by the backend as the public homepage at `/`. The original single-file copy on the Desktop is kept untouched. Approved intake artists appear live in the homepage index, marked `self-reported`, with no simulated funding.

### The honest totals

> **4,253,039 is a sum of eight artists’ monthly listeners, not 4.25 million unique fans.** Listeners overlap across artists, and Spotify’s figure already includes programmed/playlist/radio listening. Do not call it reach, audience size or unique fans.

The same warning applies to followers and top-track streams. In fact, “GLACIER GIRL” appears as the top track for several of the eight artists, so summing top-track streams across profiles would double-count the same recording.

---

## 3. What the platform must do

### For fans

- Discover underground Nigerian artists by city, scene, genre and momentum.
- Understand **why** an artist is ranked where they are.
- Compare artists fairly, with dates and sources attached.
- Follow artists, build a watchlist, earn non-financial recognition.
- Use the product on a cheap Android phone, on a slow connection, without creating an account just to browse.

### For artists

- Claim a profile and prove control of platform accounts.
- Submit evidence for metrics that are not publicly available.
- See what is verified, what is self-reported, and what is missing.
- Correct errors and dispute unfair data.
- Understand what would improve their standing without being promised a specific outcome.

### For the UG MARKET team

- Review applications and evidence in a queue.
- Ingest metrics with provenance, retries and anomaly checks.
- Publish or hide a score with one auditable action.
- See stale data, failed jobs and provider quota problems before users do.
- Answer “where did this number come from?” in seconds.

### Explicit non-goals for this phase

- Payments, funding, shares, wallets, tokenisation or investment contracts.
- Public monetary valuations of real artists.
- Automated scraping of Spotify or other platforms.
- A mobile native app. A PWA is enough.
- Microservices, Kubernetes or a data lake before there is a measured need.

---

## 4. The artist-value model

### 4.1 What the industry actually measures

There is no single public, universal formula for an artist’s monetary value. Valuation standards describe **approaches** (income, market, cost), and analytics companies publish **proprietary composite scores**. UG MARKET should therefore publish a transparent index of observed signals and keep financial valuation separate.

| Metric | What it really means | What it is not | Access reality | How UG uses it |
|---|---|---|---|---|
| Spotify monthly listeners | Unique listeners in a rolling 28-day window, including active and programmed sources | Fans, unique people across artists, revenue | Not in the documented Web API artist object; licensed provider or artist evidence | Audience depth, with a clear definition and date |
| Spotify monthly active listeners | Subset who intentionally streamed in the last 28 days | Public monthly listeners | Artist dashboard / first-party export | Optional engagement evidence, with consent |
| Spotify followers | Accumulated accounts that chose to follow | Monthly activity or reach | Not on the current Web API `ArtistObject` (the Personal-tier schema exposes only `external_urls`, `href`, `id`, `images`, `name`, `type`, `uri`); artist-page snapshot or licensed provider only | Audience depth only; never the sole rank |
| Spotify popularity | A proprietary 0–100 relative index of track popularity | Listener count or revenue | Not exposed on the current Web API `ArtistObject`; no longer a usable public input | Avoid; relative, opaque and not a count |
| YouTube subscribers | Channel subscribers, rounded down to three significant figures | Viewers or unique people | Official YouTube Data API `channels.list` | Audience depth, with rounding disclosed |
| YouTube views | Views counted when a video starts, including autoplay and co-views | Unique viewers or completed watches | Official YouTube Data API | Engagement/discovery context, not “fans” |
| Instagram followers | Accounts following a professional account | Reach, engagement or sales | Instagram Graph Business Discovery for professional accounts, with an access token | Audience depth if the account is verified |
| Instagram engagement rate | Interactions divided by followers, usually per post | A universal quality measure | Provider or first-party insights; median across posts | Engagement quality, with minimum denominators |
| TikTok followers/likes/views | Platform-specific attention signals | Cross-platform reach | Provider or owned account | Optional breadth/engagement |
| Apple Music streams | Streams reported by Apple | Public unique listeners | Licensed provider; no free public artist-stat API | Audience/streaming context |
| Boomplay / Audiomack plays | Important African-platform consumption signals | Global reach | Provider or artist dashboard | Strong relevance for the Nigerian cohort |
| Shazam counts | People identifying a track | Streams or sales | Licensed provider | Discovery demand |
| Radio airplay | Spins/audience on monitored stations | Streaming popularity | Licensed provider | Regional breadth |
| Playlist reach/adds | Curatorial distribution | Guaranteed streams | Licensed provider | Discovery context; avoid over-weighting |
| Chartmetric Score | Proprietary 0–100 relative composite across 16 platforms | A valuation or a universal truth | Paid API/dashboard | Benchmark only, if licensed; never the only input |
| Ticket sales, merch, DSP revenue | Money actually earned | Audience size | First-party statements, receipts, contracts | Commercial proof; private by default |
| Brand deals, sync, grants | Contracted income and validation | Recurring audience value | Contracts and invoices | Commercial proof; private by default |
| Press, awards, editorial features | Reputation and gatekeeper validation | Revenue | Human review, links | Qualitative context, not a score pillar without a source |
| Catalog royalty income | Net income from masters/publishing | Stream counts | Royalty statements, contracts | The only defensible basis for a monetary valuation |

**Key industry lesson:** serious analysts look at a *basket* of signals because each platform measures something different. A single number is a convenience, not the truth.

### 4.2 Three different numbers — never mix them

| Number | Question it answers | Inputs | Output | Who sees it |
|---|---|---|---|---|
| **UG Signal Score** | How strong is this artist’s observed audience and momentum relative to peers? | Public/consented reach, engagement, momentum, discovery signals | 0–100 index, band, confidence, breakdown | Public, only when rights and coverage allow |
| **UG Commercial View** | What might this artist/business be worth, or how fundable is it? | Verified revenue, rights, contracts, growth, concentration, risk | Currency range and assumptions, or a private fundability grade | Private by default; shared with consent |
| **Fan Level** | How active and helpful is this fan in UG MARKET? | In-app actions, watchlists, streaks, contributions | XP, level, badges | Public profile, with privacy controls |

Why separate them:

- A public score that includes revenue becomes a wealth ranking and punishes artists who keep their finances private.
- A monetary value derived from streams is not defensible and can mislead artists, fans and future partners.
- A fan level that can be bought destroys trust. Money must never buy rank.

### 4.3 The UG Signal Score (public index)

#### Purpose

Compare artists fairly within a defined cohort, show the receipts, and make the result explainable. It is **not** a valuation and must never be labelled “artist worth.”

#### Cohort

Default cohort for launch:

> Nigerian artists with an approved profile, at least one verified platform account, and enough data coverage in the scoring window.

Filters can include city, genre and career stage. The cohort definition is stored with every score. An artist is never compared to a global superstar by default.

#### Normalisation

For each metric:

1. Use the latest **comparable** snapshot in the window.
2. Apply `log1p()` to heavy-tailed count metrics (listeners, followers, views).
3. Winsorise at the 5th and 95th percentile to stop one outlier dominating.
4. Convert to a percentile rank within the cohort: `100 × (rank − 0.5) / N`.
5. Store the raw value, percentile, source, date and confidence alongside the score.

Percentile means “better than X% of this cohort,” not “X% good.” A score of 70 is not 70% of a naira valuation.

#### Pillars and starting weights

| Pillar | Weight | What goes in | Guardrail |
|---|---:|---|---|
| **Audience depth** | 35% | Streaming listeners, video subscribers, social followers; streaming weighted highest | Never sum across platforms or artists; use available metrics only |
| **Engagement quality** | 25% | Follower-to-listener ratio, median Instagram engagement, median YouTube like rate, first-party save/completion rate | Minimum denominators; median not mean; no ratio if the base is too small |
| **Momentum** | 25% | Same-source 28-day and 90-day change in listeners, views and followers | Requires at least two comparable snapshots; absolute change plus capped percentage |
| **Discovery breadth** | 15% | Verified presence across independent platforms, chart/playlist/radio/Shazam signals | Cap platform count; require meaningful thresholds, not empty accounts |

Starting weights are a product decision, not an industry law. They must be published, versioned and reviewed. A reasonable alternative for a first release is **40% audience, 25% engagement, 20% momentum, 15% discovery**; the exact weights matter less than consistency and transparency.

#### Formula

```
pillar_score(p) = weighted average of available normalised metrics in pillar p
coverage        = share of pillar weight with usable data
signal_score    = Σ (pillar_weight × pillar_score) / Σ (pillar_weight for available pillars)
```

Rules:

- If `coverage < 0.60`, return `status: "insufficient_data"` instead of a number.
- If momentum is missing but the other pillars cover at least 75%, return `status: "provisional"` and label it “Reach & engagement only — momentum pending.”
- Never silently replace missing data with zero. Zero is a data point; missing is not.
- If a metric is restricted by data rights, it is excluded and coverage falls. The system does not pretend it saw it.

#### Worked example (illustrative, not a real artist)

Suppose the four pillar scores are 72, 61, 55 and 48:

```
0.35 × 72 = 25.20
0.25 × 61 = 15.25
0.25 × 55 = 13.75
0.15 × 48 =  7.20
Total       = 61.40
```

The artist would show **61 / 100**, band “Building,” with the four pillar scores, dates, sources and confidence. If momentum were missing, the system would show “Provisional” and would not claim 61 is a complete picture.

#### Bands

| Band | Score | Meaning |
|---|---:|---|
| Early | 0–39 | Little verified signal or very early audience |
| Building | 40–59 | Consistent signal in some areas |
| Breaking | 60–74 | Strong signal across multiple areas |
| Leading | 75–89 | Scene-leading verified signal |
| Flagship | 90–100 | Exceptional, sustained, multi-platform signal |

Bands are labels, not promises. They must not be used in contracts, fundraising or press without context.

#### Leaderboards

- **Top Signal:** ranked by the composite score, within a declared cohort.
- **Rising:** ranked by momentum, with a minimum audience floor and a cap on tiny-base growth.
- **Most Supported:** only after payments/legal review; must be visually and mathematically separate from artist quality.
- **City/Scene:** “Rising in Port Harcourt,” “Lagos alté,” etc.
- **Season:** weekly/monthly views are fine, but the underlying score is a rolling measurement, not a game that resets history.

Rules:

- Show the cohort, date, model version and coverage on every leaderboard.
- No paid placement inside a ranked list. Sponsored content is clearly separated and excluded from the score.
- Do not call a leaderboard “the best artists in Nigeria.” Call it “the highest UG Signal scores in this cohort on this date.”

#### Anti-gaming

- Flag sudden single-day jumps beyond a plausible threshold.
- Compare engagement quality with audience growth; bought followers often produce weak engagement.
- Use provider audience-quality reports where available (for example, account creation patterns).
- Require human review before a suspicious artist enters a public leaderboard.
- Never let an artist pay to remove a fraud flag. They can dispute it with evidence.
- Keep an audit trail of every exclusion and reinstatement.

#### Model governance

- Every score stores `model_version`, weights, cohort rule, input snapshot IDs and calculation time.
- Weight changes require a new version and a public changelog.
- Do not retroactively rewrite old scores. Recompute as a new version.
- Run a backtest before changing weights; check whether the change simply rewards artists who are already famous.
- Have an artist advisory group review the wording and dispute process before launch.

### 4.4 The UG Commercial View (private)

#### When it is allowed

Only when:

- The artist has consented to a commercial review.
- Revenue and rights documents are verified.
- A qualified reviewer (accountant/valuation professional) has signed off.
- The output is labelled as an indicative range, not an offer or investment advice.

#### Inputs

- Trailing-12-month gross revenue by source: DSP, YouTube, live, merch, sync, brand, grants, other.
- Net cash flow after distribution fees, collaborator splits, recoupment, administration and verified expenses.
- Rights: master ownership, publishing share, neighbouring rights, territory, term, encumbrances.
- Growth and recurrence: is income growing, flat or declining? How concentrated is it?
- Risk: top-track share, top-platform share, key-person dependence, contract termination, litigation, data quality.

#### Methods

1. **Income approach / discounted cash flow (DCF)** — the primary method for a going concern or royalty stream.

```
EV = Σ [ FCF_t / (1 + r)^t ] + TV
TV = FCF_n × (1 + g) / (r − g)     (or an exit multiple, cross-checked)
```

Where `FCF` is net cash flow attributable to the artist/business, `r` is a risk-adjusted discount rate, `g` is long-run growth, and `TV` is terminal value. Every assumption is shown.

2. **Market approach** — compare to actual transactions or multiples for similar rights, then adjust for size, growth, rights, term and risk. Use only reliable comparables; do not invent a market multiple.

3. **Cost approach** — estimate what it would cost to rebuild the audience/catalog. Useful as a floor or sanity check, not as fair market value.

#### Illustrative DCF (hypothetical only)

Assume a hypothetical artist has **₦12,000,000** of verified net cash flow in year 1, growing 15% a year, discounted at 30%, with a five-year explicit forecast and no terminal value:

| Year | Cash flow | Present value at 30% |
|---:|---:|---:|
| 1 | ₦12,000,000 | ₦9,230,769 |
| 2 | ₦13,800,000 | ₦8,165,680 |
| 3 | ₦15,870,000 | ₦7,223,487 |
| 4 | ₦18,250,500 | ₦6,390,000 |
| 5 | ₦20,988,075 | ₦5,653,000 |
| **Total** | | **≈ ₦36,663,000** |

If a terminal value of 3× year-5 cash flow were added, the total would be roughly **₦53,600,000**. The gap shows why the assumptions matter. This is **not** a valuation of any real artist; it is a teaching example.

#### Output format

- Low / base / high range, currency and as-of date.
- Method, forecast horizon, discount rate, growth, terminal assumption.
- Evidence checklist and reviewer.
- Sensitivity table: what happens if growth is 10% instead of 15%, or the discount rate is 35%.
- A plain-English warning: “Indicative only. Not an offer, investment advice, or a guarantee of earnings.”

#### Public display

Default: **private**. Publish only with the artist’s written consent, and only as a range with methodology. Never publish a single “worth” number for a real person.

### 4.5 Confidence and provenance

Every metric and score carries:

- `source` — who supplied it.
- `source_url` — where a human can check it.
- `observed_at` — the date the source says the value applies to.
- `captured_at` — when UG fetched or received it.
- `period_start` / `period_end` — the measurement window.
- `method` — API, provider, manual evidence, statement.
- `confidence` — A/B/C/D.
- `is_estimate` — true/false.
- `public_display` — allowed/restricted.
- `supersedes_id` — the previous snapshot, if this is a correction.

| Grade | Meaning | Examples | Public score? |
|---|---|---|---|
| **A** | Strongest: first-party financial/account evidence, reviewed | Royalty statement, audited accounts, signed contract, platform export with verified ownership | Yes, if display rights allow |
| **B** | Strong public/provider evidence with stable identity match | Licensed provider snapshot, official YouTube API, verified professional Instagram account | Yes, with date and source |
| **C** | Artist-supplied evidence, reviewed but not independently reconciled | Screenshot/export from Spotify for Artists, YouTube Studio, Boomplay dashboard | Show as “self-reported”; exclude from verified totals; only a marked provisional display |
| **D** | Unverified, stale, inferred or ambiguous | Social post, unsourced claim, old screenshot, mismatched artist identity | No public score |

**Rules:**

- A “verified” badge must say **what** is verified: identity, account ownership, metric source, or financials. Do not use one vague tick for all four.
- A **full public score** needs grade A/B coverage, a stable artist match, and at least two comparable snapshots.
- Grade C (self-reported) evidence may only power a **marked provisional display** where every affected number is labelled “self-reported” and coverage is shown. It never produces bands presented as a verdict and never powers a headline leaderboard.
- Grade D never contributes to any public score.
- A “verified total” may include only A/B metrics. C metrics appear separately.
- A metric older than its freshness threshold is marked stale and may be excluded from the score.
- A single snapshot cannot produce momentum, no matter how large the number.

### 4.6 What we can honestly say today

- **4,253,039** is the sum of eight artists’ monthly listeners in the 3 December 2026 snapshot. It is not unique fans.
- **477,886** is the sum of eight followers. It is not a deduplicated audience.
- There is **no verified growth trend** for these eight artists in the current database, because there is only one dated snapshot.
- There is **no monetary valuation** of any artist.
- The demo’s funding, shares and support numbers are **simulated**.
- The correct public wording is: “Sum of artist-level monthly listeners, 3 Dec 2026. Overlaps not removed.”

---

## 5. Data rights: the gate that decides what can be public

### 5.1 The Spotify constraint

Spotify’s official artist object does **not** include monthly listeners. The current Personal-tier OpenAPI schema’s `ArtistObject` exposes only `external_urls`, `href`, `id`, `images`, `name`, `type` and `uri` — no followers and no popularity field — and the only artist paths are `/artists`, `/artists/{id}` and `/artists/{id}/albums` (there is no artist top-tracks endpoint). New apps start on the Personal tier, and Business access requires a registered business, verification and approval.

More importantly, the Spotify Developer Policy (effective 7 January 2027) says developers must not:

> “analyze the Spotify Content or the Spotify Service for any purpose, including without limitation, creating new or derived listenership metrics, benchmarking, functionality, usage statistics, user metrics…”

That is a direct restriction on a public “artist ranking” derived from Spotify data. It applies regardless of whether the data arrived through Spotify’s API or a third-party feed, unless the applicable contract grants otherwise. Treat this as a **must-review** item, not a technical detail.

### 5.2 The provider constraint

- **Chartmetric** standard terms prohibit copying, storing, redistributing or reselling the service, and prohibit claiming ownership of derived content. Public display and derivative use need a negotiated licence.
- **Soundcharts** terms prohibit public exploitation of the service and data without authorisation, and restrict export, sharing, redistribution, caching and reuse. A standard API plan is not a public-display licence.
- **Viberate** sells API bundles with defined limits; public redistribution and derivative rights still need to be confirmed in the contract.
- **YouTube** and **Instagram** each have their own API terms, attribution rules, quota limits and restrictions. An API key is not a licence to do anything you want with the data.

### 5.3 The decision tree

```
Do we have written permission to display the metric publicly
and to derive a score from it?
        │
        ├── YES → public metric / public score, with attribution and date
        │
        └── NO  → private/admin-only metric
                  public page shows:
                    - a source link, or
                    - artist-consented first-party evidence, or
                    - nothing
                  score excludes the metric and shows lower coverage
```

### 5.4 Data-rights matrix

| Source | Can we get it? | Public display? | Derivative score? | Decision |
|---|---|---|---|---|
| Spotify official Web API | Artist metadata and images only; no monthly listeners, no followers/popularity on `ArtistObject`, no top-tracks endpoint | Only with Spotify terms and attribution | Restricted by Developer Policy rule 13 | Do not build the public score on this |
| Licensed provider (Chartmetric/Soundcharts/Viberate) | Yes, paid; coverage varies | Contract-dependent; standard terms often prohibit public redistribution | Contract-dependent | Negotiate a public-display/derivative licence before launch |
| YouTube Data API | Channel stats, public video stats | Yes, subject to YouTube terms and attribution | Review terms; do not assume | Use for verified channel stats if compliant |
| Instagram Graph Business Discovery | Followers/media for professional accounts | Subject to Meta terms | Review terms | Use only for claimed professional accounts |
| Artist-provided export/screenshot | Yes, with consent | Yes, labelled self-reported | Yes, with consent and review | Primary bootstrap path |
| UG first-party actions | Yes | Yes | Yes | Safe, but not an industry audience metric |
| Manual public-page snapshot | Technically possible | Rights review required | Rights review required | Demo/seed only; do not automate or scrape |
| Scraping public pages | Technically possible | No | No | Do not build |

### 5.5 What this means for the current demo

The eight-artist snapshot is a **manually archived demo dataset**, not a live feed. Before a public launch:

1. Review the rights for displaying those figures publicly.
2. Keep the source and date attached.
3. Do not refresh them by scraping.
4. If rights are unclear, use synthetic data for public marketing and keep the real snapshot in the private admin.
5. Do not describe the demo as “live Spotify data.”

### 5.6 The bootstrap path that does not depend on a provider

Until a public-display licence is signed:

- Artists claim profiles and submit **their own** Spotify for Artists / YouTube Studio / Boomplay exports.
- Admin verifies the file, the account ownership and the date.
- Public pages show “Artist-provided, reviewed on [date]” with grade C.
- The public score is either hidden or explicitly “provisional, self-reported.”
- UG first-party signals (watchlists, fan actions, event check-ins) can power a separate “UG community signal,” clearly not an industry audience measure.
- A licensed provider is added later as a second source, not as the only source.

This is slower, but it builds trust and avoids a launch that depends on a contract you do not yet have.

---

## 6. Three technical options

### 6.1 The shape all three share

```
 Fans / artists / admins
          │
      CDN + WAF
          │
   Web app + API  ──────────────  Auth / sessions
          │
   ┌──────┼───────────┐
   │      │           │
Postgres  Object     Job queue
          storage    + worker
                         │
                 Provider adapters
                 (licensed / official /
                  manual evidence)
```

All three options use the same:

- Domain model and API contract.
- Score engine and confidence rules.
- Data-rights policy.
- Ingestion adapters.
- Admin verification workflow.
- Security baseline.

The difference is **where the pieces run and how much you operate**.

### 6.2 Option A — Lean Launch modular monolith (recommended)

**What it is:** one codebase, one web deployment, one database, one worker.

| Layer | Choice |
|---|---|
| Frontend | Next.js + TypeScript + React, server-rendered artist pages for SEO, PWA for offline |
| API | Next.js route handlers or a small Fastify service in the same repo |
| Database | PostgreSQL (managed: Neon, Supabase, RDS, or the PaaS’s Postgres) |
| ORM / migrations | Drizzle ORM + SQL migrations |
| Auth | Auth.js or a managed auth provider (Clerk/Supabase Auth) with email magic links; admin MFA |
| Files | S3-compatible object storage (Cloudflare R2, AWS S3, Backblaze B2) |
| Jobs | One small worker process using the same codebase, or a platform cron + queue |
| Email | Resend/Postmark/SES |
| Hosting | Render, Fly.io, Railway or a similar PaaS |
| Edge | Cloudflare DNS/WAF/cache |
| Observability | Sentry + uptime checks + structured logs + a simple status page |

**Why it is the recommendation**

- One deployable is easier to reason about, debug and back up.
- Server-rendered artist pages are good for search and sharing.
- A worker can run ingestion and scoring without blocking web requests.
- It is close enough to the current Node code that the migration is incremental.
- Costs are predictable and low at the start.
- You can split the worker or API later without changing the domain model.

**Trade-offs**

- A single region and a single primary database.
- The PaaS has limits on long-running jobs, disk and connection counts.
- You will eventually need a separate worker service or queue.
- You must resist the temptation to put everything in one giant process.

**Indicative cost band (excluding data provider):**

- Early: **$0–70/month** (small web + worker, managed Postgres, storage, email, monitoring).
- Traction: **$75–250/month** (larger instances, backups, more storage, paid monitoring).
- Data provider: separate; see §6.6.

> These are planning bands, not quotes. Confirm current vendor pricing before purchase.

**Best for:** the first public launch, 1–10k monthly active users, a solo founder or a small team, Nigeria-first.

### 6.3 Option B — Managed serverless / BaaS

**What it is:** the frontend and API live on a serverless platform; the database, auth and storage are a managed backend-as-a-service; durable jobs are a separate managed service.

| Layer | Choice |
|---|---|
| Frontend | Next.js on Vercel |
| API | Next.js route handlers / server actions, or Supabase Edge Functions |
| Database | Supabase Postgres with row-level security |
| Auth | Supabase Auth (or Clerk) |
| Files | Supabase Storage or S3 |
| Jobs | Inngest, Trigger.dev or a scheduled serverless function |
| Email | Resend/Postmark |
| Observability | Sentry + Vercel analytics + Supabase logs |

**Pros**

- Fastest path to a polished frontend with preview deployments.
- Managed auth, storage, database and realtime.
- Very little server maintenance.
- Good developer experience for a frontend-heavy team.

**Cons**

- More vendors and more contracts to review.
- Serverless timeouts and cold starts complicate long ingestion jobs.
- Database connection pooling and row-level-security policies need care.
- Usage-based costs can spike with image traffic, egress or background jobs.
- Vendor lock-in is real, especially around auth and storage.
- Data residency and processor terms need review.

**Indicative cost band (excluding data provider):**

- Early: **$25–150/month**.
- Traction: **$150–500/month** or more, depending on usage.

**Best for:** a team that wants the least ops and is comfortable with managed services; a launch where frontend speed matters more than infrastructure control.

### 6.4 Option C — Scale-ready container platform

**What it is:** separate frontend, API and workers, with managed data services and full observability.

| Layer | Choice |
|---|---|
| Frontend | Next.js on a CDN |
| API | NestJS or Fastify in containers |
| Database | Managed PostgreSQL with multi-AZ and point-in-time recovery |
| Cache/queue | Redis + BullMQ |
| Workers | Separate ingestion, scoring and email workers |
| Files | S3-compatible object storage |
| Hosting | Docker Compose on a VPS, or a managed container service |
| Edge | Cloudflare or a cloud load balancer + WAF |
| Observability | OpenTelemetry, Grafana, Sentry, uptime checks |
| Infrastructure | Terraform or another infrastructure-as-code tool |
| Environments | Local, staging, production, with separate databases |

**Pros**

- Independent scaling of web, API and workers.
- Predictable performance and resource limits.
- More control over data residency and vendor choice.
- Easier to add a data warehouse, read replica or multi-region later.
- A clear path to enterprise/security reviews.

**Cons**

- Highest cost and operational burden.
- Needs someone who can run containers, backups, upgrades and incidents.
- Easy to over-engineer before product-market fit.
- More moving parts means more failure modes.

**Indicative cost band (excluding data provider):**

- Early: **$80–300/month**.
- Scale: **$300–1,000+/month**, plus staff time.

**Best for:** after traction, with a team that can operate it; enterprise contracts; heavy ingestion; data-residency requirements.

### 6.5 Side-by-side comparison

| Criterion | A — Lean Launch | B — Serverless/BaaS | C — Scale-Ready |
|---|---|---|---|
| Time to first public release | Fastest with control | Fastest overall | Slowest |
| Operational burden | Low | Very low | High |
| Monthly infra band | Low | Low–medium | Medium–high |
| Scales to | Thousands of users | Tens of thousands, with care | Hundreds of thousands+ |
| Background jobs | Small worker | Managed job service | Dedicated workers |
| Vendor lock-in | Low–medium | High | Low–medium |
| Data control | Good | Medium | Strong |
| SEO / SSR | Strong | Strong | Strong |
| Team fit | Full-stack generalist | Frontend-heavy | Platform/DevOps |
| Best stage | Launch | Fast MVP | Traction/enterprise |

### 6.6 Recommendation and trigger points

**Choose A now.** It is the best balance of speed, cost, control and learning. It also keeps the door open: the domain model, API and score engine are portable to B or C.

Move to **C** when any of these is true:

- More than ~10,000 monthly active users, or sustained peak traffic above ~100 requests/second.
- Ingestion for more than ~500 artists daily, or a job backlog that regularly exceeds 15 minutes.
- You need multi-region, data residency, enterprise SLAs or a security review that the PaaS cannot satisfy.
- You have at least one person who can own infrastructure and incidents.

Choose **B** instead if:

- You have a frontend-heavy team and no one who wants to operate a worker.
- You are comfortable with usage-based pricing and vendor lock-in.
- You want the fastest possible path to a polished, interactive PWA.

**Data provider budget (published prices, 22 Dec 2026; confirm before purchase):**

- **Chartmetric:** prepaid API at **$0.01 per request** (2 credits for premium endpoints), $5 minimum top-up, 25 requests/second; fixed-rate plans start at **$350/month** for 1 request/second. Public-display rights must be negotiated.
- **Soundcharts:** Starter **$50/month** for 10,000 requests; Developer **$250/month** for 500,000; Startup **$500/month** with premium endpoints. Public-display rights must be negotiated.
- **Viberate:** API 60 at **€300/month**, API 120 at **€550/month**, up to API 1,500 at **€5,000/month**; history depth varies by plan. Public-display rights must be confirmed.

A realistic first-year plan is **Option A + a small provider pilot only after the contract review**, or **artist-consented evidence first** if the provider licence is too expensive or too restrictive.

---

## 7. Domain model and data flow

### 7.1 Target tables

The current `artists` table stores metrics inline. That is fine for a demo but wrong for a platform: it overwrites history and cannot show provenance. The target model separates **identity**, **platform accounts**, **metric definitions**, **snapshots** and **scores**.

#### Core identity

| Table | Purpose | Key fields |
|---|---|---|
| `users` | Fan, artist, reviewer, admin accounts | `id`, `email`, `auth_provider_id`, `role`, `status`, `mfa_enabled`, `created_at`, `last_login_at` |
| `artist_members` | Who may manage an artist profile | `user_id`, `artist_id`, `role`, `verified_at` |
| `artists` | Canonical artist identity | `id`, `slug`, `name`, `aliases`, `bio`, `city`, `country`, `genres`, `status`, `verified_at`, `merged_into_id` |
| `artist_platform_accounts` | Verified links to Spotify/YouTube/Instagram/etc. | `id`, `artist_id`, `platform`, `external_id`, `handle`, `url`, `ownership_status`, `verified_by`, `verified_at`, `is_primary` |
| `applications` | Intake and review | Existing fields plus `evidence_status`, `reviewer_id`, `decision_reason`, `consent_version` |

#### Metrics and evidence

| Table | Purpose | Key fields |
|---|---|---|
| `metric_sources` | Where data comes from | `id`, `name`, `type`, `licence_status`, `terms_url`, `reliability_tier` |
| `metric_definitions` | One definition per metric | `id`, `key`, `label`, `unit`, `platform`, `description`, `direction`, `aggregation`, `is_public` |
| `metric_snapshots` | Immutable observed values | `id`, `artist_id`, `platform_account_id`, `metric_key`, `value`, `unit`, `period_start`, `period_end`, `observed_at`, `captured_at`, `source_id`, `confidence`, `is_estimate`, `public_display`, `raw_payload_ref`, `ingestion_run_id`, `supersedes_id` |
| `evidence_files` | Screenshots, exports, statements | `id`, `artist_id`, `application_id`, `type`, `storage_key`, `checksum`, `uploaded_by`, `reviewed_by`, `status`, `retention_until` |
| `ingestion_runs` | Job history | `id`, `provider`, `status`, `started_at`, `finished_at`, `rows_read`, `rows_written`, `error`, `idempotency_key` |
| `data_quality_issues` | Anomalies and stale data | `id`, `artist_id`, `metric_key`, `issue_type`, `severity`, `details`, `status`, `resolved_by` |

#### Scores and commercial views

| Table | Purpose | Key fields |
|---|---|---|
| `score_models` | Versioned weights and rules | `id`, `version`, `weights_json`, `cohort_rule`, `min_coverage`, `created_at` |
| `artist_scores` | Score snapshot | `id`, `artist_id`, `model_id`, `score`, `band`, `coverage`, `confidence`, `status`, `as_of`, `breakdown_json`, `computed_at` |
| `commercial_valuations` | Private valuation range | `id`, `artist_id`, `currency`, `range_low`, `range_high`, `method`, `assumptions_json`, `evidence_refs`, `reviewer`, `status`, `created_at` |
| `corrections` | Artist disputes and fixes | `id`, `artist_id`, `metric_key`, `claim`, `evidence_file_id`, `status`, `resolution`, `resolved_by` |

#### Fans and gamification

| Table | Purpose | Key fields |
|---|---|---|
| `fan_profiles` | Public fan identity | `id`, `user_id`, `display_name`, `avatar_url`, `level`, `xp`, `privacy_json` |
| `watchlists` | Artists a fan follows | `user_id`, `artist_id`, `created_at` |
| `fan_actions` | Auditable points events | `id`, `user_id`, `action_type`, `artist_id`, `points`, `idempotency_key`, `created_at` |
| `achievements` | Badge definitions | `id`, `key`, `name`, `criteria_json`, `points`, `is_active` |
| `user_achievements` | Earned badges | `user_id`, `achievement_id`, `earned_at`, `source_action_id` |
| `leaderboard_snapshots` | Reproducible rankings | `id`, `period`, `cohort`, `model_id`, `generated_at`, `rows_json` |

#### Trust and operations

| Table | Purpose | Key fields |
|---|---|---|
| `audit_logs` | Append-only admin/action history | `id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `before_json`, `after_json`, `ip_hash`, `created_at` |
| `consents` | Privacy consent versions | `id`, `user_id`, `purpose`, `version`, `granted_at`, `withdrawn_at`, `ip_hash` |
| `outbox` | Reliable email/job dispatch | `id`, `type`, `payload_json`, `status`, `attempts`, `next_attempt_at` |
| `feature_flags` | Safe rollout | `key`, `enabled`, `cohort`, `updated_by`, `updated_at` |

### 7.2 Entity resolution rules

- One platform account maps to one artist. Unique constraint on `(platform, external_id)`.
- Prefer stable IDs (Spotify artist ID, YouTube channel ID, Instagram professional account ID, ISNI) over names.
- Store aliases and misspellings; never merge on name alone.
- A merge creates a redirect and an audit record; it does not delete the old row.
- The same track can appear on multiple artist profiles. Track-level streams are not artist-level totals.
- A human reviews any merge that changes a public score.

### 7.3 Ingestion flow

1. **Schedule** a job per provider/metric group.
2. **Fetch** with a timeout, retry/backoff, jitter and an idempotency key.
3. **Store the raw payload** if the contract allows; otherwise store a hash and the minimum needed.
4. **Validate** schema, types, ranges, timestamps and duplicates.
5. **Normalise** into `metric_snapshots` with source, period and confidence.
6. **Compare** with the previous snapshot; flag implausible jumps.
7. **Resolve** the artist/account; if ambiguous, quarantine for review.
8. **Publish** only if `public_display` and confidence rules allow.
9. **Recompute** scores as a new versioned snapshot.
10. **Invalidate** caches and emit an audit event.
11. **Alert** on failure, staleness or quota exhaustion.

### 7.4 Adapters

| Adapter | Use | Notes |
|---|---|---|
| `LicensedProviderAdapter` | Cross-platform metrics | Contract-gated; map provider IDs to UG artists; respect display/derivative rights |
| `YouTubeAdapter` | Channel and video stats | Official API; quota; subscriber rounding; attribution |
| `InstagramAdapter` | Professional account stats | Business Discovery; access token; only claimed accounts |
| `ManualEvidenceAdapter` | Screenshots/exports/statements | Human review; checksum; expiry; grade C or A depending on document |
| `FirstPartyAdapter` | UG watchlists, fan actions, event check-ins | Own data; privacy-safe; not an industry audience metric |

Every adapter implements the same interface:

```ts
interface MetricAdapter {
  key: string;
  fetch(input: FetchInput): Promise<RawObservation[]>;
  validate(observation: RawObservation): ValidationResult;
  normalise(observation: RawObservation): MetricSnapshotInput;
  rights: {
    publicDisplay: boolean;
    derivativeScore: boolean;
    storageDays: number | null;
  };
}
```

### 7.5 Validation and anomaly rules

- Reject negative counts, future timestamps, impossible units and duplicate `(artist, metric, observed_at)` rows.
- Compare day-over-day change with a robust threshold; flag rather than auto-delete.
- Cross-check two sources when available; if they differ by more than a configured tolerance, show a reconciliation warning.
- Detect follower/listener jumps with no corresponding engagement change.
- Detect a sudden geography mismatch or a burst of new accounts where the provider exposes audience quality.
- Mark data stale after the metric’s freshness window (for example, 48 hours for daily listeners, 7 days for weekly charts).
- Never “fix” a suspicious value silently. Store the flag and the reviewer decision.

### 7.6 Corrections and disputes

1. Artist submits a correction with evidence.
2. Ticket is linked to the artist and metric.
3. Reviewer compares the evidence with the source.
4. If accepted, insert a new snapshot with `supersedes_id`; do not edit the old row.
5. Recompute the score as a new version.
6. Notify the artist and record the audit trail.
7. If rejected, explain why in plain language and allow an appeal.

### 7.7 Retention

- Keep metric snapshots for trend analysis, subject to provider contracts.
- Keep evidence only as long as needed for verification and legal obligations; define a retention date at upload.
- Delete rejected application PII on a schedule; keep aggregate counts.
- Keep audit logs longer than operational data, but redact sensitive fields.
- Do not keep raw provider payloads beyond the contract’s allowed period.

---

## 8. API contract

### 8.1 Conventions

- Base path: `/api/v1`.
- JSON only; UTF-8.
- Dates/times: ISO 8601 UTC.
- Money: integer minor units plus ISO 4217 currency, never floating point.
- Pagination: cursor-based, `limit` capped at 100.
- Errors: stable machine code plus human message plus request ID.
- Idempotency: `Idempotency-Key` on POST/PATCH that create or change data.
- Auth: secure, httpOnly session cookies for the web; short-lived bearer tokens only for trusted server-to-server calls.
- Versioning: additive changes in v1; breaking changes in v2.
- OpenAPI 3.1 document generated from the same schema used by the server.
- No PII in URLs, logs or analytics events.

### 8.2 Public endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Service health |
| `GET` | `/artists` | List approved artists; filters: `city`, `genre`, `band`, `sort`, `cursor` |
| `GET` | `/artists/:slug` | Artist profile, metrics, score, provenance, confidence |
| `GET` | `/artists/:slug/history?metric=&from=&to=` | Dated history for one metric |
| `GET` | `/artists/:slug/score` | Current score plus breakdown and model version |
| `GET` | `/leaderboards?cohort=&period=` | Reproducible ranking snapshot |
| `GET` | `/metrics/definitions` | Public metric glossary |
| `GET` | `/methodology` | Score methodology and changelog |
| `GET` | `/data-sources` | Source list and rights status |

### 8.3 Artist portal endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/artist/claims` | Claim a profile; upload proof |
| `GET` | `/artist/me` | Own profile and verification status |
| `PATCH` | `/artist/me` | Edit bio, links, city, genre (reviewed) |
| `POST` | `/artist/evidence` | Request a signed upload; submit evidence |
| `GET` | `/artist/metrics` | Own metrics with provenance and gaps |
| `POST` | `/artist/corrections` | Dispute a metric or score |
| `GET` | `/artist/export` | Download own data as JSON/CSV |

### 8.4 Admin endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/admin/applications?status=` | Review queue |
| `POST` | `/admin/applications/:id/approve` | Approve and create artist |
| `POST` | `/admin/applications/:id/reject` | Reject with reason |
| `POST` | `/admin/artists/:id/verify-platform` | Verify account ownership |
| `POST` | `/admin/artists/:id/metrics` | Add a reviewed manual snapshot |
| `POST` | `/admin/artists/:id/valuations` | Create a private commercial view |
| `POST` | `/admin/ingestion-runs` | Trigger a provider job |
| `GET` | `/admin/data-quality` | Stale, missing, anomalous data |
| `GET` | `/admin/audit-logs` | Filter by actor/entity/action |
| `POST` | `/admin/score-models/:id/activate` | Activate a version after dry run |

### 8.5 Example public response (target shape, not the current API)

```json
{
  "artist": {
    "slug": "scottyolorin",
    "name": "scottyolorin",
    "verified_identity": false,
    "city": null,
    "genres": [],
    "signal": {
      "score": null,
      "status": "insufficient_data",
      "reason": "Coverage is 35% (audience depth only). Momentum needs two comparable snapshots; engagement and discovery signals are not yet ingested.",
      "confidence": "B",
      "coverage": 0.35,
      "as_of": "2026-12-03",
      "model": "ug-signal-v1.0",
      "breakdown": []
    },
    "metrics": [
      {
        "key": "spotify_monthly_listeners",
        "label": "Spotify monthly listeners",
        "value": 810577,
        "unit": "listeners",
        "period": "rolling 28 days",
        "observed_at": "2026-12-03",
        "captured_at": "2026-12-03T18:00:00Z",
        "source": "archived Spotify artist page",
        "source_url": "https://open.spotify.com/artist/3CyKLwlqtYmQxNt4cWflKx",
        "confidence": "B",
        "public_display": "demo-review-required",
        "note": "Not a unique-fan count; summing across artists double-counts overlaps."
      }
    ]
  }
}
```

The `null` score is deliberate: coverage is below the 60% threshold, so the API returns a status and a reason instead of a number. `verified_identity`, `city` and `genres` are also left empty because they are not verified for this artist in the snapshot. The example does not fill gaps with guesses.

### 8.6 Error shape

```json
{
  "error": {
    "code": "INSUFFICIENT_HISTORY",
    "message": "A momentum score needs two snapshots at least 21 days apart.",
    "request_id": "req_01J..."
  }
}
```

### 8.7 Rate limits

- Public reads: generous but cacheable; per-IP and per-route limits.
- Auth: strict limits, progressive delays, bot protection.
- Applications: per-IP and per-email limits; honeypot; duplicate checks.
- Evidence uploads: per-user daily cap; file size/type limits.
- Admin: separate, audited limits.
- Provider jobs: respect the provider’s rate limits; queue, do not hammer.

---

## 9. UX and “creature comforts”

“Creature comforts” are the small things that make a product feel safe, fast and human. They are not decoration. They are trust features.

### 9.1 Product principles

1. **Show the receipt.** Every number has a source, date and definition.
2. **Say “we don’t know” clearly.** Missing data is better than a fake zero.
3. **Never punish the artist for being small.** Compare within a cohort; explain the context.
4. **Never let money buy rank.** Support and quality are separate.
5. **Work on a cheap phone.** If it fails on a ₦80k Android on 3G, it is not ready.
6. **No dark patterns.** No fake urgency, hidden fees, forced login or confusing opt-outs.
7. **Respect the artist’s story.** Metrics support the music; they do not replace it.

### 9.2 Fan-facing comforts

#### P0 — must have at launch

- **Mobile-first layout:** 360px minimum, thumb-friendly targets (at least 44×44px), bottom navigation.
- **Low-data mode:** no autoplay video, lazy images, responsive image sizes, skeleton loaders, retry buttons, cached last-viewed pages.
- **No login to browse.** Login only for watchlists, badges and personalization.
- **Source receipts:** tap any metric to see definition, source, date, confidence and “what this is not.”
- **Verified vs self-reported badges:** separate identity, account ownership and metric verification.
- **“As of” date and stale warning** on every profile and leaderboard.
- **Compare mode:** compare two artists on the same metric and date; if dates differ, show a warning and do not imply a trend.
- **Search that forgives:** aliases, spelling tolerance, “did you mean,” and a clear “claim this profile” path.
- **Empty and error states** that tell the user what to do next, not just “something went wrong.”
- **Share cards:** a clean image/link with artist name, score (if allowed), date and “source: UG MARKET.” Do not imply Spotify endorsement.
- **Accessibility:** WCAG 2.2 AA target; keyboard navigation, visible focus, contrast, captions, reduced motion, screen-reader labels.
- **Privacy:** minimal data collection, clear notice, delete account, export data.

#### P1 — after launch

- **Watchlist and “For you”** based on followed artists, city and genre.
- **Weekly “what changed” digest:** new peak, new release, momentum shift, with dates.
- **Scene pages:** “Rising in Port Harcourt,” “Lagos alté,” “Abuja drill.”
- **Fan profile:** level, badges, contributions, privacy controls.
- **Streaks and challenges:** daily/weekly discovery missions; capped points; no pay-to-win.
- **Artist milestones:** first 100k listeners, first editorial playlist, first chart entry, with source and date.
- **Notifications:** opt-in email digest first; push later; quiet hours; easy unsubscribe.
- **Pidgin/English toggle:** only with native-speaker review; do not machine-translate artist bios.
- **Offline/PWA install:** cached profiles and leaderboards; “last updated” banner.
- **Public status page:** ingestion delays and known issues.

#### P2 — later delight

- **Collectible non-financial badges:** “Early supporter,” “Scene explorer,” “Curator.”
- **Artist of the week / scene spotlight:** editorial, clearly separate from rank.
- **Collaborative collections:** fan-made “Port Harcourt essentials” lists, moderated.
- **Event check-ins:** only if a reliable event data source exists.
- **Referral rewards:** non-cash, capped, anti-abuse; never affects artist score.

### 9.3 Artist-facing comforts

- **Claim checklist:** profile, platform accounts, evidence, consent, payout details (later).
- **Preview before publish:** see exactly what fans will see.
- **Verification status:** identity, account ownership, metric source, financials — each separate.
- **Gap list:** “We need a second snapshot for momentum,” “Instagram is not verified,” “This metric is self-reported.”
- **Correction ticket:** upload evidence, track status, get a plain-language decision.
- **Data export:** own metrics and provenance as JSON/CSV.
- **No surprise ranking:** artists can see the methodology and the inputs before a public score changes.
- **Right to be unranked:** an artist can opt out of public ranking while keeping a profile. The platform should respect that without punishing them.

### 9.4 Admin and team comforts

- **Review queue with counts** by status, age and risk.
- **Evidence preview** next to the claim; checksum and upload date.
- **Diff view:** current vs proposed metric, with source and date.
- **One-click approve/reject** with a required note; bulk actions with confirmation.
- **Undo within a window** for accidental approvals (soft delete + audit).
- **Data-quality dashboard:** stale, missing, anomalous, unverified.
- **Provider quota and job status** in one place.
- **“View as public”** before publishing.
- **Score dry run:** see the effect of a weight change before activation.
- **Runbooks:** provider outage, stale data, breach, rollback, backup restore.
- **Role-based access:** reviewer, admin, finance (future), support.
- **MFA for admins** and short session lifetimes.

### 9.5 Engineering comforts

- Typed API contracts and generated clients.
- Seed data and one-command local reset.
- Staging with synthetic data; never test on real artist PII.
- Feature flags for score v1, provider adapters and fan accounts.
- Preview deployments for UI changes.
- Migrations checked in CI; no manual production edits.
- Structured logs with request IDs; no PII.
- Error tracking with release tags.
- Accessibility and performance checks in CI.
- A short architecture decision record (ADR) for each major choice.

### 9.6 Accessibility and low-bandwidth budgets

| Target | Budget |
|---|---|
| Initial JS (gzipped) | Under ~200 KB for the public profile route |
| Largest Contentful Paint | Under 2.5s on a mid-range Android over 4G |
| Interaction to Next Paint | Under 200ms for common actions |
| Image payload | Responsive AVIF/WebP; no oversized hero images |
| Offline | Last-viewed artist and leaderboard pages available |
| Contrast | WCAG 2.2 AA |
| Touch targets | At least 44×44px |
| Motion | Respect `prefers-reduced-motion` |
| Language | Plain English; Pidgin only with review |

### 9.7 Anti-dark-pattern rules

- No fake countdowns or “only 2 spots left.”
- No hidden fees or pre-ticked consent.
- No forced account creation to view public data.
- No “pay to increase your score.”
- No leaderboard that mixes spending with quality.
- No confusing “verified” badge that implies more than it does.
- No infinite scroll that traps; provide pagination or a clear end.
- No notification spam; digest by default.
- No selling fan data or using it for ad targeting without explicit consent.

---

## 10. Common mistakes to design out

Most platforms in this space fail on measurement, rights or trust — not on code. Use this section as a design-review checklist. Every row is a known failure mode with the rule this blueprint adopts instead.

### 10.1 Metrics and data mistakes

| # | Mistake | Why it hurts | Rule we adopt |
|---|---|---|---|
| 1 | Summing monthly listeners across artists and calling it “unique fans”, “reach” or “audience”. | Artists’ listeners overlap and Spotify’s figure includes programmed listening; the sum is not deduplicated. | Call it “sum of artist-level monthly listeners”. The current 4,253,039 is exactly that. Never call it reach. |
| 2 | Summing top-track streams across artists. | The same recording can sit on several profiles. In our own 3 Dec 2026 snapshot, “GLACIER GIRL” is the top track on three of the eight profiles with the same 8,716,528 streams; adding them would triple-count it. | Track-level metrics stay per track and are de-duplicated by track ID before any aggregate. |
| 3 | Treating one snapshot as a trend. | A single number has no direction; “rising” from one reading is invented. | Momentum requires at least two comparable snapshots at least 21 days apart. |
| 4 | Ranking artists measured on different dates, definitions or providers. | It compares apples to oranges and the order can flip for purely technical reasons. | Only compare the same metric, definition and comparable window; show the date on every row. |
| 5 | Treating followers as fans, reach or engagement. | Following is a one-click, cumulative act; it says little about current listening. | Followers count toward audience depth only and are never the sole ranking input. |
| 6 | Comparing underground artists to national superstars. | The cohort is demoralising and statistically meaningless; newcomers always look like failures. | Percentile within a declared cohort (city, genre, career stage); cohort stored with every score. |
| 7 | Multiplying streams by a naira rate and calling it “artist value”. | Stream counts are not revenue, ownership or profit. It is the most common fake valuation in music tech. | No monetary valuation from streams. The Commercial View needs verified revenue and a qualified reviewer. |
| 8 | Treating Chartmetric, Soundcharts or Viberate scores as truth or as valuations. | They are proprietary relative composites with hidden weights; they are not currency values. | Benchmark only, if licensed at all; never the sole input and never called “worth”. |
| 9 | Using average engagement, or an engagement rate on a tiny denominator. | One viral post or a 50-follower account distorts the average. | Median across posts, minimum follower floor, no ratio below the floor. |
| 10 | Replacing missing data with zero, or hiding gaps. | Zero means “measured as nothing”; missing means “we don’t know”. They are different facts. | Missing never becomes zero. Coverage is shown, and under 60% returns `insufficient_data`. |
| 11 | Silently changing weights or rewriting past scores. | Users cannot trust a number whose history moves; it enables quiet favouritism. | Versioned models, immutable snapshots, supersede-don’t-edit, public changelog. |
| 12 | Conflating “monthly listeners” with “monthly active listeners”. | Spotify’s monthly listeners is a rolling 28-day unique-listener count that includes programmed listening; active listeners is a narrower, intentional subset. | Separate metric definitions with the window and inclusions written down. |
| 13 | Letting a metric’s meaning drift over time. | A “listener” that changes definition breaks every trend. | `metric_definitions` registry with unit, window, direction and description; changes are new keys. |
| 14 | Adding listeners + followers + views + subscribers into one “total audience”. | They are different units measuring different things; the sum is meaningless. | Combine only through percentile ranks within the model, never by raw addition. |
| 15 | Presenting rounded figures as exact. | YouTube subscriber counts are rounded down to three significant figures; other sources round too. | Store the value with a precision/rounding note and show it. |

### 10.2 Data-rights mistakes

| # | Mistake | Why it hurts | Rule we adopt |
|---|---|---|---|
| 16 | Assuming an API key is permission to republish and build rankings. | API terms grant access under conditions, not redistribution or derivative rights. | A rights register per source; `public_display` and `derivative_score` flags are set only by written permission. |
| 17 | Scraping Spotify, Instagram or TikTok pages because they are public. | Violates platform terms (Spotify’s policy explicitly bans crawling/scraping) and breaks without notice. | No scraping. Manual evidence from artists, official APIs, or a licensed provider. |
| 18 | Building a public ranking on data whose terms ban derived listenership metrics. | The ranking could have to be withdrawn after launch, destroying trust and the product. | The §5 gate: no public score from a source without recorded permission for both display and derivation. |
| 19 | Publishing a provider’s figures because the plan is paid. | Chartmetric and Soundcharts standard terms restrict redistribution and public exploitation. | Negotiate a public-display and derivative licence before any public use; otherwise keep it admin-only. |
| 20 | Using artist photos, logos or artwork found online. | Copyright and likeness rights belong to someone; a takedown can hit the whole page. | `image_rights` field per asset; use artist-supplied images, licensed images or approved embeds only. |
| 21 | Ignoring platform attribution and branding rules. | YouTube, Instagram and Spotify each have display and attribution requirements. | Each adapter carries its attribution text and logo rules; reviewed at adapter sign-off. |
| 22 | Keeping raw provider payloads forever. | Many contracts limit storage or reuse of raw data. | `storageDays` in each adapter contract; purge job runs on schedule. |
| 23 | Launching on the demo seed data without a rights review. | The public-page snapshot may not be licensed for public display as a product dataset. | Written ruling before launch; if unclear, keep the snapshot in admin and use synthetic data publicly. |

### 10.3 Product and UX mistakes

| # | Mistake | Why it hurts | Rule we adopt |
|---|---|---|---|
| 24 | Pay-to-win: spending money, buying shares or boosting support raises a quality rank. | It turns a discovery platform into an ad auction and destroys credibility. | Support, funding and commercial activity never enter the Signal Score or leaderboard position. |
| 25 | One vague “verified” badge. | Users assume identity, account ownership, numbers and money are all checked when maybe none are. | Four separate badges: identity, account ownership, metric source, financials. |
| 26 | Showing a score with no explanation. | A number nobody can interrogate is indistinguishable from a rumour. | Every score opens into pillars, raw values, sources, dates, model version and “what this is not”. |
| 27 | Forcing login before browsing. | Kills discovery, SEO and trust; adds friction to a curious fan on a cheap phone. | Browsing is public; accounts are for watchlists, badges and personalization only. |
| 28 | Heavy pages: autoplay video, huge images, chat widgets. | The target user is on a mid-range Android and metered data. Every extra megabyte costs real money. | Performance budgets in §9.6, low-data mode, responsive images, PWA caching. |
| 29 | No “as of” date, so stale numbers look live. | Users make decisions on months-old data without knowing. | Every value carries its date; stale data is flagged and excluded from scores. |
| 30 | Fake urgency, hidden fees, pre-ticked consent, notification spam. | Short-term conversions bought with long-term trust. | The §9.7 anti-dark-pattern list is binding on design reviews. |
| 31 | Machine-translated Pidgin, or clumsy copy that talks down to users. | Reads as inauthentic and can be outright wrong. | Plain English first; Pidgin only with native-speaker review. |
| 32 | A Lagos-only lens on a national scene. | Most underground artists and fans are outside Lagos and use Boomplay, Audiomack and radio too. | City and scene pages; local platforms are first-class metrics, not footnotes. |
| 33 | Silent errors, empty screens, endless scroll. | Users cannot tell “no data” from “broken”; infinite scroll hides the end. | Plain-language empty and error states with a next step; real pagination. |
| 34 | No way for an artist to opt out, correct or export. | Artists are the product’s supply side; ignoring them invites conflict and legal risk. | Right to be unranked, correction tickets with appeals, JSON/CSV export. |
| 35 | Comparing two artists measured on different dates without warning. | Implies a race that was never run. | Compare mode requires the same metric and date, or shows an explicit warning. |

### 10.4 Governance and ethics mistakes

| # | Mistake | Why it hurts | Rule we adopt |
|---|---|---|---|
| 36 | Publicly ranking real people without telling them. | Surprises breed disputes and make the platform feel predatory. | Notify artists before a public score goes live; publish methodology; allow opt-out. |
| 37 | Undisclosed conflicts of interest. | If UG MARKET ever backs or is paid by an artist it ranks, the whole index looks rigged. | Written conflict policy: disclose, exclude or recuse; support is always separate from rank. |
| 38 | Wording that turns a score into an investment or booking endorsement. | Invites reliance, complaints and potential regulatory attention. | Language policy: “UG Signal score in this cohort on this date”, never “worth”, “best” or “investment-ready”. |
| 39 | No appeal route for disputes. | Errors become permanent and users lose faith in corrections. | Corrections workflow in §7.6 with appeal and a public log of accepted corrections. |
| 40 | Changing the model without evidence. | New weights can simply reward the already-famous. | Dry-run, backtest, publish changelog, activate only after review. |
| 41 | Rewarding raw growth so artists buy bots. | A score that pays out on follower spikes will be gamed within weeks. | Anti-gaming checks in §4.3; engagement cross-checks; human review before suspicious entries appear. |
| 42 | Letting the headline number become the whole product. | Once the score is the product, everything is optimised for the score instead of for music. | Score is one lens among profiles, scenes, releases, stories and first-party community signals. |

### 10.5 Engineering and operations mistakes

| # | Mistake | Why it hurts | Rule we adopt |
|---|---|---|---|
| 43 | Overwriting metrics in place (today’s Phase 1 table does this for simplicity). | History disappears, provenance is lost, and trends become impossible. | Append-only `metric_snapshots` with `supersedes_id` for corrections. |
| 44 | Ingestion or form handling without idempotency. | A retry creates duplicate artists, double counts or duplicate applications. | `Idempotency-Key` plus unique constraints on natural keys. |
| 45 | No audit trail for admin actions. | Cannot answer “who approved this and why?” after a dispute or incident. | Append-only `audit_logs` on every admin mutation. |
| 46 | Treating the Phase 1 admin bearer token as production authentication. | One shared static secret, no MFA, no attribution, leaks easily. | Real accounts, RBAC, MFA for admins, short sessions, rotation. |
| 47 | No backups, or backups never restored. | A bad migration or deleted database becomes an unrecoverable loss. | Daily backups plus point-in-time recovery, plus a restore drill before launch and quarterly after. |
| 48 | Secrets in the repo, over-scoped keys, no rotation. | One leaked commit exposes every provider and email account. | Secret store/env vars, per-environment keys, least privilege, rotation plan. |
| 49 | Trusting a role or price check done in the browser. | Trivial to bypass with developer tools. | Every authorization and ownership check happens server-side. |
| 50 | Public upload buckets or unbounded uploads. | Evidence files contain phone numbers and private analytics; leaks are a data-breach event. | Private bucket, signed URLs, 10 MB cap, image/PDF allowlist, malware scan, no SVG. |
| 51 | No rate limits on applications, uploads or auth. | Spam, storage abuse and credential stuffing. | Per-IP, per-account and per-route limits; honeypot stays; bot protection on auth. |
| 52 | Microservices, Kubernetes or a data lake before product-market fit. | Burns the budget on operations nobody uses. | Option A first; move to Option C only on the §6.6 triggers. |
| 53 | Testing against real artist data, or no staging. | A test run can overwrite real metrics or leak PII. | Staging uses synthetic data only; production data never copied down. |
| 54 | Monitoring uptime only, not data freshness. | The site looks green while the numbers are three weeks stale. | Freshness SLO and alerts per adapter (see §12.3). |

### 10.6 Legal and compliance mistakes (Nigeria)

| # | Mistake | Why it hurts | Rule we adopt |
|---|---|---|---|
| 55 | Launching funding, shares or wallets before legal review. | SEC Nigeria’s Crowdfunding Rules 2021 require investment-based crowdfunding through a registered intermediary; an unregulated structure can be shut down or worse. | Payments and funding are last; a written legal opinion gates the phase. |
| 56 | Collecting emails, phone numbers and evidence files with no privacy notice or lawful basis. | NDPA 2023 requires a lawful basis and transparent information. | Versioned privacy notice, recorded consent, lawful-basis register. |
| 57 | Skipping a Data Privacy Impact Assessment for high-risk processing. | NDPA s.28 requires a DPIA *before* high-risk processing begins; the GAID 2025 lists mandatory categories (including scoring/profiling and cross-border transfers). | DPIA before fan accounts and before any public scoring; signed by a certified DPO. |
| 58 | Assuming that hosting abroad needs no transfer safeguards. | Cross-border transfer rules (s.41–43) apply to personal data leaving Nigeria. | Record the transfer basis for each vendor; prefer adequacy/contractual safeguards; treat as a DPIA trigger. |
| 59 | No breach plan when the law gives 72 hours. | NDPA s.40(2) requires notifying the Commission within 72 hours of becoming aware of a risky breach. | Incident runbook, contact list and templates prepared before launch. |
| 60 | Keeping rejected applications and old evidence forever. | Retention without purpose increases breach impact and breaches storage-limitation principles. | Retention dates at upload; scheduled deletion; aggregate counts kept instead. |
| 61 | No DPO or NDPC registration where required. | GAID 2025 sets out DPO designation and registration/CAR obligations for controllers of major importance. | Designate a DPO (or licensed service), publish contact, confirm registration status with counsel. |
| 62 | Presenting simulated demo numbers as real traction. | Misleads users, artists, partners and possibly investors. | Every simulated value carries a visible label; never cite demo funding as real. |

### 10.7 Where the current build is deliberately temporary

Being honest about what exists today keeps the plan credible.

| Today | Why it is acceptable for now | What replaces it, and when |
|---|---|---|
| `artists` table stores one current value per metric. | Phase 1 is an intake/review demo; simple schema keeps it testable. | Normalised `metric_snapshots` + definitions in Phase 2. |
| One “verified” idea, with `metrics_source = self-reported` for intake. | Enough to exercise the approval flow. | Four separate verification badges in Phase 2–3. |
| A single dated snapshot (3 Dec 2026). | Real, dated and sourced; good for a roster demo. | A second comparable snapshot wave in Phase 3, then scheduled ingestion. |
| Simulated funding, shares and support on the desktop demo. | Clearly labelled as simulated; shows the product vision. | No funding feature at all until Phase 6 legal sign-off. |
| Admin access by a single bearer token. | Local-only, bound to 127.0.0.1. | Real accounts, RBAC and MFA before anything is hosted publicly. |
| Seed data taken from public pages. | Labelled `spotify-snapshot`; no scraping automation. | Rights review ruling; licensed source or synthetic public data until then. |

---

## 11. Security, privacy and trust

### 11.1 Data protection under Nigerian law — practical checklist

This is a plain-English engineering summary, not legal advice. A Nigerian data-protection lawyer or licensed DPCO should confirm each item before its phase.

| Requirement | What it means for UG MARKET | Phase |
|---|---|---|
| Lawful basis and transparency (NDPA 2023) | Tell users what we collect and why; record consent where consent is the basis; privacy notice in plain English, versioned. | Phase 2 (before public intake) |
| Data minimisation | Collect only what the workflow needs. No BVN, NIN, bank details or payout data until payments exist and are legally reviewed. | Always |
| Data-subject rights | Access, correction, deletion, objection, restriction and portability. Build admin tooling to find and export/delete one person’s data. | Phase 2 |
| Data Privacy Impact Assessment (NDPA s.28) | Required *before* processing likely to be high risk. GAID 2025 Art. 28 lists mandatory cases including scoring/profiling and cross-border transfers. Use the GAID schedule; have a certified DPO vet and sign it. | Before Phase 3 scoring and Phase 4 fan accounts |
| Data Protection Officer (NDPA s.32; GAID Art. 11) | Designate a DPO (staff or contracted service), publish contact details, and give them the DPIA role. | Before public launch |
| Registration and filings (GAID Art. 9) | If designated a controller/processor of major importance, register with NDPC and file the Compliance Audit Return through a licensed DPCO as applicable. Confirm scope with counsel. | Before public launch |
| Breach notification (NDPA s.40) | Notify the Commission within **72 hours** of becoming aware of a breach likely to risk people’s rights; tell affected people without undue delay where risk is high. Keep a register of all breaches. | Runbook ready before launch |
| Cross-border transfers (NDPA s.41–43) | Hosting, email and analytics vendors abroad mean personal data leaves Nigeria. Record the legal basis and safeguards per vendor; use contractual clauses/adequacy; include in the DPIA. | At vendor selection |
| Processor agreements | DPA/processor terms with hosting, database, email, error tracking and data providers. | Before each vendor goes live |
| Retention | Retention date at upload; delete rejected applications and old evidence on schedule; keep aggregate counts only. Audit logs stay longer but are redacted. | Phase 2 |
| Cookies and analytics | Privacy-respecting analytics only; no ad trackers, no selling data, no third-party pixels on artist pages. | Phase 2 |

### 11.2 Security baseline

Target: OWASP ASVS 5.0 Level 1 for public surfaces and Level 2 for admin and artist-evidence surfaces, verified by self-assessment at Phase 2 and an external review before any payment feature.

| Area | Baseline |
|---|---|
| Authentication | Email magic link or OTP for fans and artists; passkeys later. Admin accounts require TOTP MFA. No shared static tokens. |
| Sessions | httpOnly, Secure, SameSite cookies; rotate on privilege change; server-side revocation on logout; short admin sessions, re-auth for sensitive actions. |
| Authorization | Server-side role checks on every route; deny by default; object-level ownership checks on every artist/application/evidence ID (prevents IDOR). |
| Input and output | Schema validation at every boundary; parameterised queries; output encoding; strict Content-Security-Policy; HSTS; referrer policy; no inline scripts where avoidable. |
| Artist content | Bio and links through a strict sanitizer/Markdown allowlist; no raw HTML. |
| File uploads | Private bucket; signed upload and download URLs (short expiry); 10 MB cap; images/PDF only; no SVG; malware scan; checksum stored; reviewer preview only, never execute. |
| Secrets | Environment/secret manager only; separate keys per environment; least-privilege scopes; rotation runbook; secret scanning in CI. |
| Abuse | Per-IP, per-account and per-route rate limits; honeypot on public forms; bot protection on auth; duplicate detection; upload quotas. |
| Audit | Append-only `audit_logs` for admin and verification actions; data exports and permission changes logged. |
| Backups | Daily automated backup plus point-in-time recovery; encrypted; tested restore before launch and quarterly after. |
| Dependencies | Lockfiles; automated vulnerability alerts; review before adding packages; minimal dependency surface. |
| CI checks | Typecheck, tests, lint, secret scan, dependency audit, migration check on every PR. |
| Disclosure | `security.txt` and a monitored security email; acknowledge within 3 working days, fix high-severity within 30 days. |
| Incident response | Named incident lead (founder until the team grows), severity levels, 72-hour clock, notification templates, blameless post-mortem within 5 working days, action items tracked. |

### 11.3 Scoring-integrity controls

- **Rights register** published at `/data-sources`: each source, its status (licensed / official API / artist evidence / demo only) and what it may be used for.
- **Frozen methodology:** every score stores the model version and input snapshot IDs, so any historical number can be reproduced.
- **Four-eyes for sensitive changes:** a second person (or the founder plus a documented checklist) reviews model activation, fraud exclusions and any score affecting an artist UG MARKET has a relationship with.
- **Conflict-of-interest policy:** if UG MARKET ever financially supports or is paid by an artist, that artist is excluded from ranked leaderboards or flagged, and the decision is recorded. Today no such relationships exist.
- **Spot audits:** each quarter, re-derive a random sample of scores from raw snapshots; report discrepancies.
- **Public corrections log:** accepted corrections, their dates, and the score impact.

---

## 12. Deployment and operations

### 12.1 Environments

| Environment | Data | Purpose | Who can reach it |
|---|---|---|---|
| Local | Synthetic seed + generated fixtures | Development and tests | Developer |
| Staging | Synthetic only — never real PII | Demos, QA, provider sandbox tests | Team |
| Production | Real data, least privilege | Public site | Everyone (public), staff (admin) |

Production secrets never appear in staging or local. Personal data is never copied from production to a lower environment; if a production bug needs reproducing, use anonymised or synthetic data.

### 12.2 Delivery pipeline

1. Pull request: typecheck, unit/integration tests, lint, secret scan, dependency audit.
2. Preview deploy on the PR.
3. Migration check: expand–contract only — add nullable columns first, backfill, switch reads, drop old columns in a later release.
4. Merge to main → automatic staging deploy → smoke tests.
5. Manual approval → production deploy.
6. Post-deploy smoke tests; roll back to the previous release if they fail.
7. No manual edits to the production database. Every schema or data change is a reviewed migration.

### 12.3 Monitoring, SLOs and alerts

| Area | What we watch | Target / alert |
|---|---|---|
| Availability | `/health` uptime check | 99.5% monthly; alert on 2 consecutive failures |
| Latency | p95 TTFB and page LCP | p95 response under 500 ms; LCP under 2.5 s on mid-range Android/4G |
| Errors | Error-tracking rate | Alert when error rate exceeds 1% of requests for 5 minutes |
| Ingestion | Last successful run per adapter | Alert when data is older than its freshness window (48 h default) |
| Provider quota | Requests used vs plan | Warn at 80%, page at 95% |
| Auth abuse | Failed logins, magic-link floods | Alert on abnormal spike; auto-throttle |
| Backups | Backup job status and age | Alert if the latest backup is over 26 hours old |
| Cost | Daily spend vs budget | Alert at 80% of monthly budget |
| Public status | Status page and incident banner | Updated during any P1/P2 incident |

### 12.4 Runbooks (one page each, written before launch)

| Runbook | Trigger | First actions | What not to do |
|---|---|---|---|
| Provider outage | Adapter errors or timeouts | Keep last good data with “as of” date and stale badge; queue retries; notify status page if prolonged | Do not zero values or fabricate a replacement |
| Data anomaly | Jump beyond plausible threshold | Quarantine snapshot; flag artist; human review | Do not silently delete the snapshot |
| Bad score release | Score error report or audit mismatch | Roll back to previous model version; recompute; publish changelog note | Do not edit stored historical scores |
| Suspected data breach | Alert from monitoring, provider or user | Contain, preserve evidence, assess risk, start 72-hour clock if needed, notify, post-mortem | Do not delete logs or contact press before facts |
| Backup restore | Data loss or corruption | Restore to isolated environment, verify, then cut over | Do not restore straight over production without checks |
| Key rotation | Leak, staff change, schedule | Rotate, revoke old key, check access logs | Do not reuse the old key |
| Admin lockout | Lost MFA device | Identity check via two channels, reset, audit | Do not add a backdoor password |

### 12.5 Operating rhythm

| Cadence | Activity |
|---|---|
| Daily | Triage alerts; check ingestion and backups |
| Weekly | Review queue and data-quality dashboard; check provider quota and error trends |
| Monthly | Dependency updates; cost review; spot-check new public scores; review access list |
| Quarterly | Restore drill; model review and backtest; rights-register review; score spot-audit; confirm DPIA is still accurate |
| Annually | Refresh DPIA; confirm NDPC filings incl. Compliance Audit Return where applicable; full security review |

---

## 13. Cost plan

All figures are planning bands based on published prices checked on **22 December 2026**. They are not quotes. Exchange-rate conversion is not assumed; confirm current pricing and terms before purchase.

### 13.1 Monthly infrastructure bands (excluding people, legal and data-provider licence)

| Item | A — Lean Launch | B — Serverless/BaaS | C — Scale-ready |
|---|---|---|---|
| Web + API compute | $0–25 | $0–20 | $20–100 |
| Managed PostgreSQL | $0–25 | $0–25 | $50–150 |
| Worker / scheduled jobs | $0–15 | $0–20 | $20–60 |
| Redis / queue | included | managed in plan | $10–30 |
| Object storage + CDN | $1–10 | $1–10 | $10–25 |
| Transactional email | $0–15 | $0–15 | $0–15 |
| Error tracking + uptime | $0–15 | $0–15 | $20–50 |
| **Early total (planning band)** | **$0–70/month** | **$25–150/month** | **$80–300/month** |
| **Traction total (planning band)** | **$75–250/month** | **$150–500+/month** | **$300–1,000+/month** |

### 13.2 Data provider pilot (published prices, 22 Dec 2026)

| Provider | Entry | Mid | Upper | Notes |
|---|---|---|---|---|
| Chartmetric API | $0.01/request prepaid, $5 minimum top-up | $350/month fixed (1 request/s) | Custom | Premium endpoints cost 2 credits; dashboard plans from ~$40/month are not API access. Public-display rights must be negotiated. |
| Soundcharts API | $50/month (10,000 requests) | $250/month (500,000 requests) | $500/month (premium endpoints) | History and endpoints vary by plan. Public-display rights must be negotiated. |
| Viberate API | €300/month (API 60) | €550/month (API 120) | €5,000/month (API 1,500) | Confirm history depth and redistribution rights in the contract. |

A sensible first pilot is **prepaid Chartmetric (~$50/month) or Soundcharts Starter ($50/month)** *only after* a rights conversation confirms that the data can be used for a public score. Until then, spend nothing on a provider.

### 13.3 One-off and ongoing compliance budget (get written quotes; no invented figures)

- **DPIA, privacy notice and data-protection advisory:** engage a licensed DPCO or Nigerian privacy counsel before Phase 3–4.
- **DPO service:** staff member or contracted DPO; publish contact details.
- **Company, contract and IP advice:** lawyer review for terms, artist consent and evidence-upload consent.
- **Crowdfunding / securities opinion:** only before Phase 6; required before any funding feature.
- **Independent security review:** before fan accounts (Phase 4) and before payments (Phase 6).

### 13.4 What not to buy yet

- No annual data-provider contract before the rights review.
- No Kubernetes, service mesh, data warehouse, native mobile app or BI suite.
- No paid advertising or influencer spend until artists and fans already find the product useful.
- No paid verification, extra regions or multi-cloud.

### 13.5 Cost guardrails

- Budget alerts at 50%, 80% and 100%.
- Hard quota caps on provider adapters; cache aggressively; batch requests.
- Start on free tiers, upgrade only when a real limit is hit.
- One kill switch per provider adapter, usable without a deploy.

---

## 14. Roadmap and exit criteria

Timings assume one full-stack developer working with a designer; double them for part-time work. Each phase has a **gate**: do not start the next phase until the exit criteria are met.

| Phase | Indicative timing | Main deliverables | Exit criteria (definition of done) | Explicitly not in this phase |
|---|---|---|---|---|
| **0. Demo & local backend** *(done)* | Complete | Desktop demo; full terminal homepage served at `/`; Node/SQLite intake, admin review, public API; 11 tests | Tests pass; browser flow works; seed data labelled; approved intake artists appear on the homepage marked self-reported | Real users, live data, payments |
| **1. Decisions & compliance** | Weeks 1–2 | Choose option A/B/C; decide data path and score visibility; rights register v1; privacy notice draft; DPIA started; named DPO/DPCO; demo labels audited | Signed decision record; written ruling on displaying the seed snapshot; DPO engaged; option chosen; budget approved | Any new product features |
| **2. Foundation** | Weeks 3–6 | Chosen stack scaffold; Postgres schema (users, artists, platform accounts, applications, snapshots, evidence, audit); auth and roles; artist claim + evidence upload; admin queue with audit and undo; public artist pages with receipts; API v1 core; CI/CD; staging; backups | ≥20 artists onboarded with provenance; staging demo clean; ASVS L1 self-check passed; restore drill passed; basic accessibility audit passed; no PII in logs | Public scores; fan accounts |
| **3. Snapshots & Signal v0.1** | Weeks 7–10 | Evidence and allowed-API ingestion; second snapshot wave; provenance storage; score model v1 in dry-run; backtest; methodology page; opt-out flow; correction tickets; anomaly flags | ≥10 artists with two comparable snapshots ≥21 days apart; scored artists at ≥60% coverage; five scores independently reproduced from raw data; model v1.0 published; correction workflow tested end to end | Fan accounts; public leaderboards |
| **4. Fan accounts & gamification** | Weeks 11–14 | Magic-link auth; watchlists; XP and badges; fan profiles with privacy controls; weekly digest; PWA/offline; low-data mode; account deletion and export | DPIA signed off before launch; privacy notice live; WCAG 2.2 AA spot audit passed; performance budgets met on mid-range Android; load test at 3× expected peak; data export and deletion tested | Payments; public composite score |
| **5. Public score & licensed data** | Week 15+ (contract-bound) | Public-display/derivative licence signed (if provider route); production adapter; public Signal score with confidence and breakdown; leaderboards with cohort and date; city/scene pages; `/data-sources` page; status page | Signed licence on file; provider data reconciled with evidence within tolerance; 30 days of stable runs; incident runbook exercised; rights register published | Funding or money features |
| **6. Funding & payments** *(only after legal sign-off)* | Separate project | Written legal opinion; registered intermediary structure as required by SEC Crowdfunding Rules 2021; payment provider; reconciliation; refunds; KYC/AML as advised | Legal opinion accepted; licensed rails live; financial controls and reconciliation; external penetration test; audit plan | Tokenisation, investment promises, or any yield language |
| **7. Scale** | Trigger-based | Move to Option C when thresholds in §6.6 are met | Sustained traffic above triggers; named infrastructure owner | Premature re-platforming |

**Four hard gates**

1. **Gate 1 (end of Phase 1):** no code for Phase 2 until the option is chosen, the seed-data display ruling is written and the DPIA is underway.
2. **Gate 2 (end of Phase 3):** no public score unless there are two comparable snapshots, an approved model version and a working dispute process.
3. **Gate 3 (end of Phase 4):** no fan accounts in production until the DPIA is signed and the privacy notice is live.
4. **Gate 4 (before Phase 6):** no money features without a written legal opinion covering securities/crowdfunding and payments.

---

## 15. Decisions needed from you

> **Status update (22 Dec 2026):** All three core launch choices are now locked in and tracked in [`docs/DECISIONS.md`](./DECISIONS.md) and [`docs/PHASE_1_2_PLAN.md`](./PHASE_1_2_PLAN.md):
> **Item 1** (`Option A — Lean Launch`), **Item 2** (`Both` — artist-consented evidence plus licensed provider pursuit), and **Item 3** (`Option B — Provisional only`).

These are the choices that unlock the build. Everything else in the blueprint can be adjusted as data arrives.

1. **Technical option** — A (Lean Launch, recommended), B (Serverless/BaaS), or C (Scale-ready). *(Chosen: **Option A — Lean Launch**.)*
2. **Launch data path** — (a) artist-consented evidence first, (b) licensed provider after contract review, or (c) both. Recommendation: artist evidence now, provider pilot only after a rights conversation. *(Chosen: **Both**.)*
3. **Public score at launch** — hidden, provisional/self-reported only, or full licensed score. Recommendation: provisional only after two comparable snapshots exist, full score only after a written display/derivative licence. *(Chosen: **Option B — Provisional only**.)*
4. **Hosting region and compliance contacts** — where production data lives, and which DPO/DPCO and lawyer will advise. Needed for the DPIA.
5. **Budget** — monthly infrastructure ceiling, and the one-off budget for DPIA, DPO and legal.
6. **Team** — who builds, who reviews artists, and who is accountable for operations and incidents.
7. **Desktop demo connection** — *done (22 Dec 2026)*: the full UG MARKET terminal is connected to the backend and served as the public homepage at `/`. No decision needed.
8. **Name and domain** — confirm the public brand and domain for launch.

**Fastest way to proceed:** confirm the remaining Gate 1 compliance and operational inputs (items 4–6 and 8) and execute [`docs/PHASE_1_2_PLAN.md`](./PHASE_1_2_PLAN.md).

---

## 16. Sources

All sources accessed **22 December 2026**. Dynamic pricing pages were accurate on that date and must be re-checked before purchase.

### Platform and API documentation

| Source | What it established | Link |
|---|---|---|
| Spotify Web API — Personal tier OpenAPI schema | `ArtistObject` exposes only `external_urls`, `href`, `id`, `images`, `name`, `type`, `uri`; no followers, popularity or monthly listeners; artist paths are `/artists`, `/artists/{id}`, `/artists/{id}/albums` (no top-tracks) | https://developer.spotify.com/reference/web-api/open-api-schema-personal.yaml |
| Spotify Web API — access tiers | New apps start on the Personal tier; Business access requires a registered business, verification and approval | https://developer.spotify.com/documentation/web-api/concepts/access-tiers |
| Spotify Developer Policy (effective 7 January 2027) | Rule 13 prohibits analysing Spotify content to create derived listenership metrics, benchmarking or user metrics; bans crawling/scraping | https://developer.spotify.com/policy |
| Spotify Developer Terms | Restrictions on storing, aggregating and redistributing Spotify content | https://developer.spotify.com/terms |
| Spotify for Artists — audience segments | Monthly listeners = unique listeners over a rolling 28-day window; monthly active listeners is a narrower subset | https://support.spotify.com/us/artists/article/audience-segments-on-spotify |
| YouTube Data API — `channels.list` | Returns `subscriberCount` (rounded down to three significant figures), `viewCount`, `videoCount`; quota cost 1 unit | https://developers.google.com/youtube/v3/docs/channels |
| Instagram Graph API — Business Discovery | Returns `followers_count` and `media_count` for professional accounts via a professional app user’s token | https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/business-discovery |

*Note: the Spotify Web API changelog URL returned “page not found” when checked, so the API-limitation statements in this blueprint rest on the live OpenAPI schema and access-tier documentation rather than on a changelog post.*

### Data providers and pricing

| Source | What it established | Link |
|---|---|---|
| Soundcharts API pricing | Plans from $50/month (10,000 requests) to $250 and $500 tiers | https://developers.soundcharts.com/pricing |
| Soundcharts Terms of Service | Restricts public exploitation, export, sharing, redistribution, caching and reuse without authorisation | https://soundcharts.com/en/terms |
| Chartmetric pricing | Prepaid API at $0.01/request (some endpoints 2 credits), fixed-rate API plans from $350/month, dashboard plans from ~$40/month | https://chartmetric.com/pricing |
| Chartmetric API docs | `cm_artist_score`, `cm_statistics`, monthly listener fields and request model | https://apidocs.chartmetric.com |
| Chartmetric support — artist score | Score is a proprietary relative 0–100 composite across platforms | https://support.chartmetric.com/en/articles/175 |
| Chartmetric Terms of Service | Prohibits copying, redistribution, reselling and claiming ownership of derived content | https://chartmetric.com/terms-of-service |
| Viberate Music Data API pricing | Entry API plan €300/month; tiers to €5,000/month | https://www.viberate.com/music-data-api/pricing/ |

### Valuation and measurement practice

| Source | What it established | Link |
|---|---|---|
| WIPO — Intellectual property valuation | Income, market and cost approaches to valuing IP; DCF and market comparables | https://www.wipo.int/en/web/business/ip-valuation |

There is no single public, industry-standard formula for an artist’s monetary value. The Commercial View in §4.4 therefore follows general income/market/cost valuation principles and is explicitly labelled indicative.

### Nigerian law and regulation

| Source | What it established | Link |
|---|---|---|
| Nigeria Data Protection Act 2023 (official gazette PDF) | s.28 DPIA; s.32 DPO; s.40 breach notification (72 hours to the Commission); ss.41–43 cross-border transfer conditions; data-subject rights | https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf |
| NDPC — General Application and Implementation Directive (GAID) 2025 | Art. 9 registration/filings for controllers of major importance; Art. 11 DPO; Art. 28 mandatory DPIA cases and certification | https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf |
| NDPC — FAQs | Cross-border transfer mechanisms: adequacy decision, transfer instrument approval, other lawful bases | https://ndpc.gov.ng/faqs |
| SEC Nigeria — Rules on Crowdfunding (2021) | Investment-based crowdfunding portals operate through a registered Crowdfunding Intermediary | https://www.sec.gov.ng/documents/1290/Rules-on-Crowdfunding_210121.pdf |

### Standards and checklists

| Source | What it established | Link |
|---|---|---|
| W3C — Web Content Accessibility Guidelines 2.2 | WCAG 2.2 Recommendation (12 December 2024); AA target for contrast, focus, targets, motion | https://www.w3.org/TR/WCAG22/ |
| OWASP Application Security Verification Standard | ASVS 5.0.0; verification levels used for the security baseline | https://owasp.org/www-project-application-security-verification-standard/ |

### Internal sources

| Source | What it established |
|---|---|
| `data/ugmarket.db` and `src/db.js` | Eight-artist snapshot dated 3 Dec 2026; totals of monthly listeners (4,253,039), followers (477,886), and top-track values used in the worked examples |
| `test/api.test.js` | 11 passing automated tests for the Phase 1 backend |
| Desktop demo `index.html` and backend homepage | Simulated funding/shares/support values, labelled as simulated; the homepage reads approved intake artists live from `/api/artists` and labels them self-reported with no funding values |

---

## 17. Glossary (plain English)

| Term | What it means here |
|---|---|
| Adapter | A small piece of code that fetches and translates data from one outside source into UG MARKET’s format. |
| API | A way for two computer systems to talk to each other; an API key is like a door key, not a licence to republish. |
| Append-only | Old records are never edited or deleted; a correction adds a new record that points to the old one. |
| Cohort | The defined group an artist is compared with, such as “Lagos alté artists with verified profiles”. |
| Confidence grade (A–D) | How reliable one metric is, from A (strong first-party evidence) to D (unverified; not used publicly). |
| Coverage | The share of the score model that has usable data for a given artist. Below 60% the system refuses to give a score. |
| DCF (discounted cash flow) | A valuation method that estimates what future cash flows are worth today. |
| DPIA | Data Privacy Impact Assessment: a documented risk assessment required before high-risk processing of personal data. |
| DPO | Data Protection Officer: the person (or service) responsible for data-protection compliance. |
| Evidence | A file an artist submits to support a number: a platform export, screenshot, statement or contract. |
| Idempotency | Designing an action so that repeating it does not create a duplicate result (e.g. clicking “submit” twice). |
| Ingestion | The automated process of collecting and storing fresh data. |
| Managed Postgres | A hosted PostgreSQL database where the provider handles backups, patching and uptime. |
| MFA | Multi-factor authentication: a password or link plus a second proof, such as an authenticator code. |
| Migration | A controlled, versioned change to the database structure. |
| Momentum | Whether a metric is rising or falling over comparable snapshots; it needs history, not one reading. |
| Monolith | One application containing the web pages, API and logic, deployed as a unit — simpler than many small services. |
| NDPA / NDPC | Nigeria Data Protection Act 2023 / Nigeria Data Protection Commission, the regulator. |
| PITR | Point-in-time recovery: restoring a database to a chosen moment, not just the last nightly backup. |
| Percentile rank | Where a value sits relative to the cohort: “higher than X% of this cohort”. |
| PWA | Progressive Web App: a website that can be installed and partly work offline on a phone. |
| Rate limit | A cap on how many requests a person or system can make in a period, to stop abuse. |
| RLS | Row-level security: database rules that restrict which rows each logged-in user can see. |
| Scraping | Automatically pulling data from web pages, usually against the site’s terms. |
| Snapshot | One dated observation of a metric, stored permanently with its source. |
| SLO | Service-level objective: the reliability or freshness target the team commits to, such as 99.5% uptime. |
| SSR / SEO | Server-side rendering (pages built on the server for speed) / search-engine optimisation (being findable on Google). |
| Staging | A test copy of the production environment, using fake data. |
| Stale | Data older than its freshness window; shown with a warning and excluded from scores. |
| Supersede | Replace a value by adding a new corrected record while keeping the original for audit. |
| Token | A digital key or credential; here, either an API access credential or a future funding unit (not built). |
| WAF / CDN | Web application firewall (filters malicious traffic) / content delivery network (serves assets from nearby servers). |
| Winsorise | Cap extreme outliers at a percentile so one huge number does not distort a score. |
| Worker | A background program that runs scheduled jobs such as data collection, off the user-facing website. |

