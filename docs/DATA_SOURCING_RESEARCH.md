# UG Market — Low-Cost & $0 Data Sourcing Research Guide

**Version:** 1.0  
**Date:** 23 December 2026  
**Status:** Data strategy & rights research (Phase 1–3 execution reference)  
**Aligned with:** [`docs/BLUEPRINT.md`](./BLUEPRINT.md) (§§4, 5, 7, 10, 13) · [`docs/DECISIONS.md`](./DECISIONS.md) · [`docs/PHASE_1_2_PLAN.md`](./PHASE_1_2_PLAN.md)

> **Goal:** Answer *"How can UG Market source real Nigerian underground / Alté artist metrics at $0 to minimal cost?"* — legally, reproducibly, and without violating Spotify Developer Policy rule 13, platform terms of service, or the **Choice B (Provisional public score)** and **Both data paths** architecture decisions.

All API quotas, terms of service, and pricing benchmarks below were verified against primary documentation on **23 December 2026**.

---

## 1. The Non-Negotiable Rights Gate

Before ingesting *any* source into UG Market's `metric_snapshots` table or `ug-signal-v1.0` scoring engine, it must pass the two-flag gate in [`BLUEPRINT.md` §5.3](./BLUEPRINT.md):

1. **`rights.publicDisplay`:** Are we legally permitted to display this metric on public UG Market artist pages (with attribution, freshness window, and date)?
2. **`rights.derivativeScore`:** Are we legally permitted to store historical snapshots and derive a composite score / peer ranking from it?

### Why Spotify Cannot Be Our Free Data Backbone (Verified Dec 2026)

- **Schema limits:** On Spotify's Personal-tier Web API (`ArtistObject`), monthly listeners, follower counts, artist popularity, and top-tracks endpoints are not exposed (`BLUEPRINT.md §5.1`).
- **Developer Policy Section III.13 (effective 7 January 2027):** Explicitly forbids developers from analyzing Spotify Content or the Spotify Service *"for any purpose, including without limitation, creating new or derived listenership metrics, benchmarking, functionality, usage statistics, user metrics"* ([Spotify Developer Policy](https://developer.spotify.com/policy)).
- **Developer Policy Section III.14 & Developer Terms:** Explicitly prohibit crawling/scraping (manual or automated) and creating persistent copies, compilations, or databases of Spotify Content ([Spotify Developer Terms](https://developer.spotify.com/terms)).

**Core strategic insight for Nigeria:** Even if Spotify allowed free public rankings, **Spotify alone misses half of Nigeria's underground reality**. Domestic consumption runs heavily across **Audiomack** (15.3M+ MAU in Nigeria), **Boomplay** (nearly 100M Africa MAU reported, with Nigerian acts dominating top all-time streams), **YouTube**, **Instagram**, **SoundCloud** (especially Lagos/diaspora Alté & experimental scenes), and **IRL live shows** across Lagos, Abuja, Port Harcourt, Ibadan, and Benin City. A multi-source, artist-consented backbone is not a compromise — it is a stronger Nigerian product.

---

## 2. Tier 1 ($0, Legal Today — UG Market's Primary Backbone)

Tier 1 sources cost **$0**, require zero paid vendor contracts, and cleanly map to UG Market's `ManualEvidenceAdapter`, `YouTubeAdapter`, and `FirstPartyAdapter` (`BLUEPRINT.md §7.4`).

### 2.1 Artist-Consented First-Party Exports & Reviewed Evidence (Grade C → Grade A)

Under **Both Data Paths** + **Choice B (Provisional public score)**, artist-submitted first-party analytics are the primary launch backbone. Artists legally own access to their own creator dashboards and can consent to UG Market verifying and publishing reviewed snapshots labelled **`self-reported (reviewed [date])`**.

#### Supported First-Party Sources for Nigerian Underground Artists

| Platform / Source | What It Gives UG Market | Export / Evidence Format | Relevance to Nigerian Underground |
|---|---|---|---|
| **Spotify for Artists** | Rolling 28-day monthly listeners, **monthly active listeners**, streams, saves, follower count, active vs. programmed source split, top cities (Lagos, Abuja, London, etc.) | CSV export (selected tables) + full-screen timestamped screenshot / 5-sec screen recording | High for Alté, diaspora-crossing indie, playlist-driven growth; separates intentional fans from passive radio |
| **Apple Music for Artists** | Plays (30s+), listeners, **Shazam counts** (built in!), top cities/countries (48-hr lag, daily refresh) | CSV export + timestamped dashboard view | Very high among Lagos/Abuja iOS & diaspora listeners; gives Shazam discovery data for $0 |
| **YouTube Studio (Insights for Artists)** | Views, **engaged views**, subscribers, watch time, audience retention, **UGC fan-upload reach** | Full CSV export across almost every dataset (best CSV support of any DSP) | Essential for music videos, live sessions, COLORS-style performances, and Shorts discovery |
| **Boomplay for Artists** | All-time & period streams, downloads, followers, top Nigerian/African cities | Claimed creator dashboard screenshot / export *(no public developer API exists)* | Critical for domestic Nigerian reach beyond card-holding Spotify subscribers |
| **Audiomack Creator Dashboard** | Streams, favorites, reposts, playlist adds, follower count, geographic breakdown, AMP stats | Creator dashboard screenshot / export | Essential — dominant free-upload funnel for emerging Nigerian underground, Alté, hip-hop, street-pop |
| **Distributor CSVs** *(DistroKid, TuneCore, CD Baby, Amuse, Ditto, RouteNote, Madverse)* | Cross-store per-ISRC stream counts & (private-only) royalty statements | Standardized CSV / TSV exports *(note: paid royalty statements lag 1–3 months vs. daily trend estimates)* | Reconciles cross-DSP totals (can elevate stream verification toward **Grade A**; keep all financial/revenue columns **strictly private** for future Commercial View) |

#### Keeping Manual Verification Fast & Tamper-Resistant (<5 Minutes/Artist)
1. **Verify account ownership once at claim time:** Require a temporary code in the artist's Instagram/YouTube/Audiomack bio or an email from their verified management/label domain (`verified_account_ownership` badge).
2. **Evidence format rules (`ManualEvidenceAdapter`):** Accept raw CSVs directly from dashboards/distributors, OR a 5-second mobile screen recording (scrolling/refreshing the native artist app with system clock visible) alongside a static screenshot — far harder to spoof than static edited PNGs.
3. **Storage & audit (`BLUEPRINT.md §11.2`):** Upload to private EU-jurisdiction R2 bucket via signed URL, record SHA-256 checksum, enforce 10 MB cap & `retention_until`, and write every approved snapshot as an append-only `metric_snapshots` row (`confidence: "C"`, `public_display: "allowed_provisional"`).

#### How to Make Artists *Want* to Submit Monthly (The Value Exchange)

Artists will ignore a form that feels like homework. Make every 3-minute monthly submission immediately pay the artist back:

1. **Free Verified Live EPK & Label/Promoter Pitch Card:**  
   Within 48 hours of review, UG Market generates a clean, mobile-first shareable page (`ugmarket.ng/a/{slug}/epk`) and 1-page PDF + Instagram Story / WhatsApp status graphic showing verified cross-platform receipts (Spotify + Apple Music + Boomplay + Audiomack + YouTube + live show count) with timestamps. Independent Nigerian artists constantly get asked for "decks and numbers" by show bookers, brand managers, PR blogs, and labels — UG Market gives them a credible, zero-design-effort pitch asset for free.
2. **Private Monthly Scene Benchmark ("Where You Stand"):**  
   Give submitting artists a private-only breakdown showing how their save rate, YouTube engagement rate, and 28-day momentum compare to the anonymous median of their peer cohort (e.g., *Lagos Alté 1k–25k tier* or *Abuja Underground*). Never publicly shame small artists; give them private intelligence that paid $40–$350/mo tools lock behind paywalls.
3. **Verified Milestone Graphics & Editorial Eligibility:**  
   Auto-generate verified milestone share cards (e.g., *First 10K Monthly Listeners*, *+40% 28-Day Momentum*, *3 Verified Live Shows*) and unlock eligibility for UG Market's **Provisional Signal** display and editorial *Scene Spotlights* (strictly earned, never paid).
4. **WhatsApp-Friendly 90-Second Monthly Receipt Drop:**  
   Send one clean monthly reminder (e.g., 1st–5th of each month) with a magic-link upload screen designed for 3G Android phones — no desktop required.

---

### 2.2 YouTube Data API v3 ($0 Official API — Verified Dec 2026)

YouTube Data API v3 is the strongest **$0 official programmatic API** available in December 2026, especially after Google's **June 2026 granular quota overhaul** and the launch of `videos.batchGetStats`.

#### Verified December 2026 Quota Structure

Per [YouTube Data API Quota Calculator](https://developers.google.com/youtube/data/determine_quota_cost), [Revision History](https://developers.google.com/youtube/data/revision_history), and [`videos.batchGetStats` Reference](https://developers.google.com/youtube/data/reference/rest/v3/videos/batchGetStats) (updated Dec 3–4, 2026):

| Method / Bucket | Quota Cost / Call | Batch Capacity | Daily Default Free Quota | How UG Market Uses It |
|---|---|---|---|---|
| **General bucket** (`channels.list`, `playlistItems.list`, `videos.list`) | **1 unit** | Up to **50 IDs** (`channels.list`, `videos.list`) or 50 items/page (`playlistItems.list`) | **10,000 units/day** | Fetch channel `subscriberCount`, `viewCount`, `videoCount`, and uploads playlist video IDs |
| **`videos.batchGetStats`** *(added June 3, 2026)* | **1 unit** *(dedicated bucket)* | Up to **50 video IDs/call** | **10,000 calls/day** (600 calls/min) | Fetch fresh (≤30d) public per-video `viewCount`, `likeCount`, `commentCount`, `duration` for profile display *(derived engagement ratios require YouTube compliance audit or Tier 1 Studio CSV)* |
| **`search.list`** *(separated June 1, 2026)* | **1 call** *(dedicated bucket)* | 1 page | **100 calls/day** | **Avoid in scheduled jobs!** Resolve channels once during onboarding via `channels.list?forHandle=@handle` (costs 1 general unit, 0 search quota) |
| **`videos.insert`** | 1 call *(dedicated bucket)* | 1 upload | 100 calls/day | Not used |

#### Verified Quota Math: 100 Artists vs. 500 Artists

Assume UG Market stores each artist's YouTube `channel_id` and `uploads_playlist_id` (`UU...`) once at onboarding, and refreshes their **25 most recent public videos** for fresh public video stats (≤30-day display window):

| Roster Size | `channels.list` (50/call, Daily) | `playlistItems.list` (Discover New Uploads) | `videos.batchGetStats` (25 videos/artist, 50/call, Daily) | Total Daily Quota Used | % of $0 Free Quota |
|---|---|---|---|---|---|
| **100 artists** | `ceil(100/50)` = **2 units** | Daily: **100 units** *(Weekly: ~15/day)* | `2,500 / 50` = **50 calls** | **102 general** + **50 `batchGetStats`** | **1.02%** general · **0.50%** batchGetStats |
| **500 artists** | `ceil(500/50)` = **10 units** | Daily: **500 units** *(Weekly: ~72/day)* | `12,500 / 50` = **250 calls** | **510 general** + **250 `batchGetStats`** | **5.10%** general · **2.50%** batchGetStats |
| **2,000 artists** | `ceil(2000/50)` = **40 units** | Daily: **2,000 units** *(Weekly: ~286/day)* | `50,000 / 50` = **1,000 calls** | **2,040 general** + **1,000 `batchGetStats`** | **20.4%** general · **10.0%** batchGetStats |

Even at **2,000 artists tracked daily**, UG Market consumes only ~20% of the $0 default quota.

#### Critical 2026 Compliance & Measurement Rules for YouTube (`YouTubeAdapter`)

1. **30-Day Refresh/Deletion Rule & May/June 2026 Derived-Metrics Policy:**  
   Under [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies) (sections III.E.4.b–h) and the [Revision History](https://developers.google.com/youtube/terms/revision-history) (updated **May 4, 2026** and **June 1, 2026**) — see also [`docs/legal/RIGHTS_REGISTER.md`](./legal/RIGHTS_REGISTER.md):
   - Non-Authorized YouTube API Data may be stored temporarily for **at most 30 calendar days** and must be refreshed or deleted. Authorized Data (via artist OAuth) requires 30-day validity checks and deletion within **≤7 calendar days** upon user revocation.
   - **Important:** YouTube Developer Policy §III.E.4.h restricts using API-returned metrics (such as raw `likeCount`) to calculate derived metrics, and YouTube's May/June 2026 **"Additional policies on derived metrics and data storage"** explicitly state that **storing public statistical history beyond 30 days and computing derived analytics metrics require passing a YouTube API Compliance Audit** for an approved analytics use case.
   - **Action for UG Market:**
     - *Immediately ($0, pre-audit):* Display fresh (≤30-day) public channel stats on profiles with YouTube attribution, and use **artist-submitted YouTube Studio CSV exports** (Tier 1) or **Authorized Data** via artist OAuth consent for engagement quality & historical momentum storage — do **not** compute derived engagement ratios from un-audited Data API `likeCount` fields.
     - *Before Phase 3–5 public multi-month YouTube trend scoring:* Submit the free YouTube API Compliance Audit & Quota/Derived-Metrics review form so multi-month historical YouTube snapshots and derived metrics are formally authorized.
2. **Measurement definition changes (store in `metric_definitions`):**
   - `subscriberCount` is **rounded down to 3 significant figures** (`BLUEPRINT.md §4.1`).
   - Since **March 31, 2025**, Shorts views count on video start/replay (`viewCount`).
   - Since **November 16, 2026**, `viewCount` across long-form, Live, and Shorts **includes TV co-views** (multiple viewers watching on one TV screen), while creator `engaged views` do not. Disclose this in the metric tooltip!
3. **December 15, 2026 Branding Update:**  
   Display compliant YouTube attribution following the updated [YouTube Branding Guidelines](https://developers.google.com/youtube/terms/revision-history) (minimum height **20px** for the YouTube logo or **12px** for the YouTube Icon).

---

### 2.3 MusicBrainz API ($0, Open Public Domain Metadata)

- **Cost & License:** **$0**, operated by the non-profit MetaBrainz Foundation. **Core** MusicBrainz metadata (artist names, MBIDs, ISNIs, aliases, release dates) is dedicated to the **public domain under CC0** — zero commercial lock-in, permanent storage permitted, derivative metadata graphs allowed ([MusicBrainz API Docs](https://musicbrainz.org/doc/MusicBrainz_API)). **Guardrail:** Exclude non-core community fields (tags/ratings/annotations licensed CC BY-NC-SA 3.0) from commercial display, and verify MetaBrainz Live Data Feed commercial licensing if ever mirroring bulk dumps at scale.
- **Access & Rate Limit:** No API key required for read endpoints; **1 request per second per IP**; requires a descriptive `User-Agent` header (e.g., `UGMarket/1.0 (ops@ugmarket.ng)`).
- **How UG Market Uses It:**
  - Canonical **MBID** (`musicbrainz` external ID in `artist_platform_accounts`) and ISNI/ISRC linking to prevent artist name collisions (`BLUEPRINT.md §7.2`).
  - Release-group discography dates (tracks release consistency & milestones) and Cover Art Archive references.
  - **Nigerian underground gap & opportunity:** Emerging Lagos/Abuja/PH acts are often missing from MusicBrainz. UG Market's onboarding checklist can help artists register their MBID + official links once, creating clean canonical identifiers that improve their discoverability globally while keeping UG Market's entity graph rock-solid.

---

### 2.4 UG Market First-Party Signals ($0, 100% Owned Rights)

First-party signals generated natively inside UG Market carry **zero third-party API restrictions** (`public_display: allowed`, `derivative_score: allowed`), provided they stay **mathematically and visually separated from streaming totals** (`BLUEPRINT.md §4.2 & §5.6`):

1. **Verified IRL Nigerian Live Show Receipts (High-Differentiation Discovery Signal):**  
   In Nigerian underground and Alté culture, packing a 300-person room in Victoria Island, Yaba, Wuse II, or GRA Port Harcourt is often a stronger breakout indicator than algorithmic Spotify radio. Build a lightweight **Show Receipt** submission flow:
   - Artist or partner promoter logs a show (date, venue, city, billing tier: *opener / guest / co-headliner / headliner*, public ticket URL such as Tix.africa / Partyvest / Eventbrite, flyer).
   - Verified via promoter confirmation email/code or ticketing listing cross-check (`confidence: B` when promoter-confirmed, `C` when flyer-only).
   - Counts toward **Discovery Breadth (15% pillar)** and artist timeline milestones — never fabricated into fake revenue.
2. **Fan Watchlists & Community Signal (Phase 4+):**  
   Authenticated fan watchlists, "Scene Explorer" bookmarks, and city/scene discovery velocity (strictly rate-limited, anti-sybil, and displayed as **"UG Community Signal"** separate from streaming metrics).
3. **Editorial & Press Receipts:**  
   Human-verified links to recognized scene publications (e.g., *The Native*, *Nataal*, *RADR Africa*, *Turntable*, *Culture Custodian*, *Afrocritik*, campus/community radio features like *NTS* / *Orijin* / *Soundcity* / *Cool FM* sessions) stored as dated qualitative receipts and capped discovery milestones.

---

## 3. Tier 2 ($0 / Freemium Official APIs — Verify Terms Before Public Scoring)

Every API below is technically accessible for $0 or freemium — **but an API key is not a license to republish or build composite scores** (`BLUEPRINT.md §10.2 #16`). We verified 2026 terms for each so UG Market only invests engineering time where rights actually hold up.

### Tier 2 Evaluation Matrix (Verified Dec 2026)

| API | Cost & Auth | Metrics Exposed | Nigerian Underground Coverage | Commercial / Storage / Derivative Terms (2026) | UG Market Decision |
|---|---|---|---|---|---|
| **Audiomack Data API** (`api.audiomack.com/v1`) | $0 developer key; OAuth 1.0a (3-legged for user actions; signed key for catalog/artist reads) | Artist profile, uploads, followers (`/follows`), favorites, reposts, play counters, genre/timeframe charts (daily–total) | **Exceptional** (15.3M+ NG MAU; core underground & Alté funnel) | Must review & confirm developer portal API terms for **public display, historical storage, and composite scoring** during key sign-up | **High priority — verify terms first.** Until written/clear terms confirm scoring rights, ingest Audiomack via Tier 1 Creator Dashboard submissions. |
| **Instagram Graph API** *(Business Discovery + Creator Insights)* | $0; Meta App Review (`instagram_basic`, `instagram_manage_insights`, `pages_read_engagement`) + Business Verification | `followers_count`, `media_count`, recent media `like_count`, `comments_count`, Reels `view_count` *(updated Apr 22, 2026)*; Creator OAuth adds reach/saves/demographics | **Very High** (primary visual & cultural hub for Alté/indie Nigeria) | Subject to Meta Platform Terms (no scraping, no data resale, strict deletion compliance; Business Discovery works **only on Business/Creator accounts**, not Personal accounts) | **Recommended for Phase 3 (`InstagramAdapter`)** strictly for **claimed Creator/Business accounts with explicit artist OAuth consent**. |
| **TikTok Display API** | $0; OAuth 2.0 **per authorizing creator only**; App Review for `user.info.stats` + `video.list`; 600 req/min | Connected user's `follower_count`, `likes_count`, `video_count`, and per-video `view_count`, `like_count`, `comment_count`, `share_count` *(no save count)* | **High** (major sound-virality engine in Nigeria) | Cannot query unauthenticated artists; TikTok Research API bans commercial apps; Display API requires App Review + disconnect/data-deletion compliance | **Recommended for Phase 3–4** as opt-in *"Connect TikTok"* inside the Artist Portal (only for consenting artists). |
| **SoundCloud API** (`developers.soundcloud.com`) | $0 self-service OAuth 2.1 + CLI registration *(expanded June 2026)*; OpenAPI on GitHub; 50 tokens/12h/app | User `followers_count`, `track_count`; track `playback_count`, `favoritings_count`, `reposts_count`, `comment_count` | **Strong for Alté / electronic / experimental / producer niche** (~966k monthly NG web visits) | **BLOCKER:** Official Help & [API Terms of Use](https://developers.soundcloud.com/docs/api/terms-of-use) state public APIs **cannot generally be used for commercial use cases**, restrict derivative works, and prohibit persistent caching/storage of User Content | **Do NOT use for commercial public scoring** without written SoundCloud partner approval. Use official embeds + Tier 1 artist screenshots instead. |
| **Deezer Simple API** (`api.deezer.com`) | $0 keyless JSON; 50 req / 5 sec per IP *(no wildcard CORS)* | Artist `nb_fan`, `nb_album`, track `rank`, chart position | **Low** in Nigerian underground compared to Audiomack/Boomplay/Spotify | **BLOCKER:** [Terms of Use](https://developers.deezer.com/termsofuse) (updated Oct 27, 2026) explicitly ban **creating a Content database / local copy**, **derivative works**, **businesses based on sound recordings**, and **implied endorsement** | **Do NOT store snapshots or feed public scores** without written Deezer permission. Skip for v1. |
| **Last.fm API** (`ws.audioscrobbler.com`) | Free key, **requires active paid Last.fm Pro account** for non-scrobbling API use | Global `listeners`, `playcount`, similar artists, tags | **Very Low** (Western desktop scrobbler bias; misses mobile NG listeners) | **HARD BLOCKER:** [API ToS](https://www.last.fm/api/tos) Clause 4.1 restricts license **solely to small, personal, non-commercial projects**, bans mass harvesting, and excludes all images | **Skip entirely.** Incompatible with commercial platform & poor Nigerian signal. |
| **Bandsintown API** (`rest.bandsintown.com`) | $0 `app_id` granted **only with written consent** from Bandsintown Inc. | `tracker_count`, `upcoming_event_count`, tour dates, venues, lineup | **Low domestically** (strong mainly for UK/EU/US diaspora tours) | Requires explicit written consent & adherence to Bandsintown Terms | **Optional Phase 4+** (request written `app_id` for diaspora tour tracking). Rely on Tier 1 **Verified IRL Show Receipts** for Nigeria. |
| **Discogs API** (`api.discogs.com`) | $0 OAuth/token; 60 req/min authenticated | Physical/vinyl discography, release credits, collector want/have counts | **Very Low** (digital-first Nigerian underground rarely presses vinyl early) | **BLOCKER:** [API ToS](https://support.discogs.com/hc/en-us/articles/360009334593-API-Terms-of-Use) prohibits **marketing analytics** without written permission and bans displaying content **>6 hours old** | **Skip for scoring.** MusicBrainz (CC0) handles discography cleanly. |
| **Genius API** (`api.genius.com`) | $0 OAuth / Bearer token (no raw lyrics via API) | Song credits, artist metadata, annotation counts | **Moderate** for lyrical/Alté/rap acts | **HARD BLOCKER:** [Genius API Docs](https://docs.genius.com/) state **commercial use is not allowed without a paid license (`api-sales@genius.com`)** | **Skip API ingestion.** Plain outbound links to Genius pages only. |

### Key Takeaway from Tier 2 Research

Most "free music APIs" (Deezer, SoundCloud, Last.fm, Genius, Discogs) have **explicit non-commercial, anti-database, or anti-derivative clauses** that would force UG Market to rip out data right after launch. The **only three Tier 2 APIs worth pursuing** (after terms/App Review verification) are:
1. **Audiomack Data API** (verify commercial/scoring terms at developer sign-up — massive Nigerian underground payoff),
2. **Instagram Graph API** (via claimed Creator OAuth / Business Discovery after Meta App Review), and
3. **TikTok Display API** (via artist-consented OAuth after TikTok App Review).

---

## 4. Tier 3: Low-Cost Paid Entry Later & What To Strictly Avoid

### 4.1 Paid Aggregator Benchmarks (Phase 5 Commercial Track)

Consistent with [`BLUEPRINT.md` §13.2](./BLUEPRINT.md) (verified Dec 2026), do **not** sign an annual data contract before proving product-market fit with Tier 1 data and securing written **public-display + derivative-score** permission:

| Provider | Verified Entry Pricing (Dec 2026) | Best Role for UG Market | Mandatory Contract Gate Before Turning On |
|---|---|---|---|
| **Chartmetric API** ([pricing](https://chartmetric.com/pricing)) | **Prepaid pay-as-you-go: $0.01/request** ($5 min top-up, 2 credits for premium endpoints, 25 req/s); fixed API from **$350/month** | Lowest-friction paid pilot (~$20–$50/mo for 50–100 artists) to benchmark & verify Grade B coverage | Standard ToS forbids copying, redistribution & derived public content — negotiate written **public-display + derivative-score addendum** first. |
| **Soundcharts API** ([pricing](https://developers.soundcharts.com/pricing)) | **Starter $50/month** (10,000 req); Developer **$250/month** (500,000 req); Startup **$500/month** | Predictable monthly API budget with broad DSP/social/radio coverage | Standard ToS restricts public exploitation, caching & reuse — negotiate written **public-display + derivative-score licence** first. |
| **Viberate API** ([pricing](https://www.viberate.com/music-data-api/pricing/)) | Entry from **€300/month** (API 60; USD plans listed from ~$350/mo) up to €5,000/mo; 14-day trial | Clean unified artist IDs & daily cross-platform refresh once funded | Confirm redistribution, caching duration, and derivative scoring rights in writing before purchase. |

> **African coverage caveat:** Even at $50–$350/month, Western aggregators often have patchy Boomplay, local Nigerian radio, and indie-venue coverage. Keep Tier 1 first-party artist submissions + Verified IRL Show Receipts active permanently — paid APIs **complement** UG Market's local moat rather than replacing it.

### 4.2 What To Strictly Avoid (Hard Red Lines)

1. **Zero scraping or unofficial proxy APIs:** Never run headless browsers, Apify scrapers, or third-party scraping wrappers against Spotify, Instagram, TikTok, Boomplay, Audiomack, or SoundCloud (`BLUEPRINT.md §5.4` & §10.2 #17). Scraped feeds break silently, risk platform bans/cease-and-desist notices, and make UG Market unfundable during due diligence.
2. **No Spotify-derived public scores without written Spotify authorization:** Never compute or publish rankings derived from Spotify Web API data or unpermitted third-party Spotify feeds in violation of Spotify Developer Policy Section III.13.
3. **No unaudited bought-follower or stream-farm inflation:** Never reward raw follower spikes blindly. Enforce `BLUEPRINT.md §4.3` anti-gaming rules: median (not mean) post engagement, minimum denominator floors, engagement-to-follower cross-checks, automatic anomaly quarantine on sudden single-day jumps, and human review before leaderboard entry.
4. **No indefinite storage of restricted raw API payloads:** Honor each adapter's `storageDays` limit (e.g., YouTube's 30-day refresh rule for un-audited non-authorized data) with scheduled purge jobs (`BLUEPRINT.md §7.7`).
5. **Never mix synthetic demo data with real artist records:** Keep synthetic datasets strictly confined to staging and explicitly labelled public preview routes until real reviewed artist profiles launch (`PHASE_1_2_PLAN.md`).

---

## 5. How Tier 1 Hits ≥60% Pillar Coverage at $0 (Making Choice B Work)

Under **Choice B (Provisional public score)** in [`PHASE_1_2_PLAN.md`](./PHASE_1_2_PLAN.md), an artist's score stays hidden (`score: null`, `status: "insufficient_data"`) until they have **≥2 comparable reviewed snapshots at least 21 days apart** and **≥60% pillar weight coverage** across `ug-signal-v1.0`:

| Pillar (`ug-signal-v1.0`) | Weight | $0 Tier 1 / Verified Inputs | Wave 1 Coverage | Wave 2 Coverage (≥21 Days Later) |
|---|---|---|---|---|
| **Audience Depth** | **35%** | Artist-consented Spotify for Artists (28d listeners) + Boomplay/Audiomack plays/followers + YouTube channel subscribers | **35%** | **35%** |
| **Engagement Quality** | **25%** | Artist-submitted YouTube Studio CSV retention/engaged-view metrics *(or OAuth/audited YouTube API data — never un-audited raw `likeCount`)* + Spotify for Artists active-listener/save rate + Instagram Creator median engagement | **25%** | **25%** |
| **Momentum** | **25%** | Same-source 28-day deltas (Wave 2 minus Wave 1 across identical platform exports/YouTube snapshots, ≥21 days apart) | 0% *(pending Wave 2)* | **25%** |
| **Discovery Breadth** | **15%** | Verified active presence across independent DSPs/socials + MusicBrainz MBID + **Verified IRL Nigerian Show Receipts** + verified editorial/radio links | **15%** | **15%** |
| **Total Coverage** | **100%** | **Fully legal at $0 data spend** | **75%** *(hidden until Wave 2 per Gate 2)* | **100% → Eligible for `Provisional (self-reported)` Score!** |

Even if an emerging artist lacks Spotify or Apple Music and submits *only* **Audiomack/Boomplay + YouTube + IRL Show Receipts** across two waves, they still achieve **75–100% pillar coverage** — keeping UG Market genuinely inclusive of underground Nigerian scenes outside the Spotify bubble.

---

## 6. 90-Day $0 Data Acquisition Playbook (First 30–50 Nigerian Underground Artists)

This playbook bridges **Phase 2 (≥20 onboarded artists)** into **Phase 3 / Gate 2 (Provisional scores on ≥2 comparable snapshots ≥21 days apart)** at **$0 data cost**.

### Target Cohort Design (Avoid a Lagos-Only Bias — `BLUEPRINT.md §10.3 #32`)

Aim for **40–50 verified artists** by Day 90 balanced across scenes and cities so cohort percentiles are statistically meaningful (`N ≥ 30` minimum for stable 5th/95th winsorisation):
- **Lagos (~45%, 18–22 artists):** Alté, indie R&B, underground hip-hop/rap, afro-fusion, experimental electronic.
- **Abuja (~20%, 8–10 artists):** Drill, alternative hip-hop, neo-soul, indie pop.
- **Port Harcourt (~15%, 6–8 artists):** PH afro-fusion, street-alt, rap, bounce/electronic.
- **Ibadan / Benin City / Enugu / Diaspora-linked (~20%, 8–10 artists):** Emerging regional scenes with active Boomplay/Audiomack/YouTube footprints.

---

### Days 1–30: Instruments, Rights Setup & Pilot Cohort (Target: 10 Artists)

1. **Finalize Tier 1 intake & EPK value-exchange assets (Week 1):**
   - Publish UG Market's plain-English **Artist Consent & Data Rights Agreement** (covering voluntary Grade C uploads, `"self-reported"` labelling, right to correct, and right to opt out of ranking).
   - Ship the **90-second mobile receipt upload guide** (3 short GIFs/screenshots showing how to capture Spotify for Artists / Audiomack / Boomplay / YouTube Studio cleanly on Android & iOS).
   - Build the **Verified Live EPK & Pitch Card** template (the #1 hook for artists).
2. **Provision $0 official API credentials (Week 1–2):**
   - Enable **YouTube Data API v3** in Google Cloud (free 10k general + 10k `videos.batchGetStats`/day) and set up `MusicBrainz` User-Agent lookups.
   - Apply for **Audiomack Data API** developer access and submit a written query confirming public-display/scoring terms.
   - Prepare Meta App Review & TikTok App Review documentation (do not block Wave 1 on review timelines).
3. **Hand-recruit the "Founding 10" Pilot Artists (Weeks 2–4):**
   - Recruit via warm intros through 3–5 trusted underground nodes: indie Lagos/Abuja/PH show promoters, bedroom producers, independent artist managers, and scene collectives (not cold spam).
   - White-glove onboard each artist on a 10-minute WhatsApp voice note / call: claim profile, verify handles, seed MusicBrainz MBID, upload **Wave 1** snapshots + last 90 days of Verified IRL Show Receipts.
   - Deliver each Founding 10 artist's **Verified EPK Card** within 24 hours and collect UX feedback on friction points.

**Day 30 Exit Checkpoint:** 10 verified artist profiles live with Wave 1 provenance receipts (`score: null`, `insufficient_data` — honest); YouTube + MusicBrainz ingestion tested; admin review time confirmed <5 min/artist.

---

### Days 31–60: Scale to 30 Artists & Lock Comparable Wave 1 Baselines

1. **Turn Founding 10 EPK cards into organic artist referrals (Weeks 5–6):**
   - Every Founding 10 artist shares their UG Market Verified EPK Card on Instagram Stories / X / WhatsApp with a subtle `"Claim your verified artist receipt on UG Market"` footer.
   - Ask each Founding 10 artist to nominate **2 peers** in their city/scene (warm referral loop → 20+ high-signal inbound claims).
2. **Partner with 3–5 Underground Show Promoters & Indie Collectives (Weeks 6–7):**
   - Offer Lagos, Abuja, and Port Harcourt indie gig organizers a free **Verified Lineup Page** linking every performing artist's UG Market profile + Verified Show Receipt in exchange for promoter sign-off on attendance bands & billing tiers.
3. **Standardize the Monthly "UG Receipt Window" (Days 1–5 of Month 2):**
   - Batch-onboard artists #11–30 during Weeks 5–8 so their **Wave 1** snapshots land in a tight calendar window (essential for fair apples-to-apples cohort dates per `BLUEPRINT.md §10.1 #4`).
   - Collect **Wave 2** snapshots (≥21 days after Wave 1) from the **Founding 10** artists.
4. **Dry-run `ug-signal-v1.0` internally (Week 8):**
   - Run the scoring engine privately on the Founding 10's two comparable waves.
   - Check outlier winsorisation, verify zero division/missing-data bugs, inspect anti-gaming flags, and independently reproduce 5 scores by hand from raw `metric_snapshots` (`PHASE_1_2_PLAN.md` Phase 3 requirement).

**Day 60 Exit Checkpoint:** ≥30 artists onboarded with verified handles & Wave 1 receipts (exceeds Phase 2 exit criterion of ≥20); Founding 10 have 2 comparable waves ≥21 days apart; private `ug-signal-v1.0` dry run verified.

---

### Days 61–90: Wave 2 Across Roster (50 Artists) & Gate 2 Provisional Activation

1. **Wave 2 Receipt Drop + Expand to 40–50 Artists (Weeks 9–11):**
   - Run the standardized Monthly Receipt Window for Artists #11–30 (collecting their **Wave 2** snapshots ≥21–30 days after Wave 1) while onboarding Artists #31–50 on Wave 1.
   - Send every Wave 2 artist their **first Private Scene Benchmark Report** (*"Your 28-day momentum vs. Lagos/Abuja/PH underground cohort median"*) — proving retention value so monthly submissions become a habit.
2. **Artist Advisory & Methodology Review (Week 11):**
   - Share private Provisional Signal previews with 5–8 Founding Artists to validate copy clarity, confirm `"Provisional (self-reported)"` wording feels fair and empowering, and test the **Correction Ticket** and **Opt-Out of Ranking** flows (`BLUEPRINT.md §9.3`).
3. **Gate 2 Activation & Paid-Data Readiness (Week 12 / Day 90):**
   - Flip the `feature_flags` toggle to enable **Choice B — `Provisional (self-reported)`** public scores *only* for artists meeting all criteria (≥2 comparable snapshots ≥21 days apart, ≥60% coverage, zero unresolved anomaly flags) — explicitly excluded from headline leaderboards.
   - Publish `/methodology` and `/data-sources` (live Rights Register).
   - **Parallel commercial track:** Armed with 40–50 real engaged Nigerian artists and proven engagement, open licensing conversations with **Chartmetric** (prepaid pilot) or **Soundcharts** (Starter $50/mo) requesting written **public-display + derivative-score** rights for Phase 5 — plus submit the **YouTube API Compliance Audit** for long-term derived analytics.

**Day 90 Exit Checkpoint:** 40–50 real Nigerian underground artists onboarded at **$0 data acquisition spend**; 25–30 artists displaying transparent, reproducible, rights-compliant **Provisional (self-reported)** Signal Scores; repeatable monthly submission loop running with Verified EPK + Private Benchmark incentives.

---

## 7. Sources (Verified 23 December 2026)

| Source / Platform | Primary URL |
|---|---|
| Spotify Developer Policy (Section III.13–14, eff. 7 Jan 2027) | https://developer.spotify.com/policy |
| Spotify Developer Terms | https://developer.spotify.com/terms |
| YouTube Data API Quota Calculator | https://developers.google.com/youtube/data/determine_quota_cost |
| YouTube Data API Revision History (`videos.batchGetStats`, granular quotas, Nov 2026 co-views) | https://developers.google.com/youtube/data/revision_history |
| YouTube `videos.batchGetStats` Reference (50 IDs/call, 10k/day bucket) | https://developers.google.com/youtube/data/reference/rest/v3/videos/batchGetStats |
| YouTube API Services Developer Policies (30-day rule, May/June 2026 derived metrics, Dec 2026 branding) | https://developers.google.com/youtube/terms/developer-policies · https://developers.google.com/youtube/terms/revision-history |
| MusicBrainz API Documentation (CC0, 1 req/sec) | https://musicbrainz.org/doc/MusicBrainz_API |
| Audiomack Data API Documentation (`api.audiomack.com/v1`) | https://audiomack.com/data-api/docs |
| Deezer Developer Terms of Use (updated Oct 27, 2026) | https://developers.deezer.com/termsofuse |
| SoundCloud API Terms of Use & Public APIs Policy | https://developers.soundcloud.com/docs/api/terms-of-use · https://help.soundcloud.com/hc/en-us/articles/115003446727-SoundCloud-Public-APIs |
| SoundCloud Developers Blog (June 2026 CLI credentials & OpenAPI) | https://developers.soundcloud.com/blog/api-credentials-cli-openapi-github/ |
| Instagram Graph API Business Discovery & Changelog (Apr–Aug 2026) | https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/business_discovery · https://developers.facebook.com/documentation/instagram-platform/changelog.md |
| Last.fm API Terms of Service (non-commercial & Pro requirement) | https://www.last.fm/api/tos |
| Discogs API Documentation & Terms of Use (60 req/min, 6h cache, no marketing analytics) | https://www.discogs.com/developers · https://support.discogs.com/hc/en-us/articles/360009334593-API-Terms-of-Use |
| Genius API Documentation (commercial license required) | https://docs.genius.com/ |
| Chartmetric, Soundcharts & Viberate API Pricing | https://chartmetric.com/pricing · https://developers.soundcharts.com/pricing · https://www.viberate.com/music-data-api/pricing/ |
