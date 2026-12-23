# UG Market — Free-Tier Hosting & EU Infrastructure Guide ($0/Month Launch)

**Version:** 1.0  
**Date:** 23 December 2026  
**Status:** Architecture & vendor evaluation (Gate 1 deliverable)  
**Aligned with:** [`docs/BLUEPRINT.md`](./BLUEPRINT.md) (§§6, 11, 12, 13) · [`docs/DECISIONS.md`](./DECISIONS.md) · [`docs/PHASE_1_2_PLAN.md`](./PHASE_1_2_PLAN.md)

> **Founder requirements addressed in this document:**
> 1. **EU hosting region** (for low latency to Nigeria/West Africa and cleaner NDPA 2023 ss.41–43 cross-border transfer governance).
> 2. **Strictly $0/month hosting plans** during Phase 1–2 build, staging, and initial synthetic-data validation.
> 3. **Direct answer:** *"Will Railway's Free Plan work for UG Market in the EU?"*
> 4. Full compatibility with **Option A — Lean Launch** (`Next.js + TypeScript + Drizzle ORM + PostgreSQL`).

All vendor pricing, limits, and regional capabilities below were verified against primary vendor documentation on **23 December 2026**. Confirm current terms before activating production workloads.

---

## 1. Executive Answer: Will Railway's Free Plan Work for UG Market in the EU?

**Short answer: No — Railway's Free Plan will not work for UG Market's EU-pinned production launch**, though it is usable for throwaway internal prototyping and **Railway Hobby ($5/month)** is an excellent low-cost upgrade path later.

### What Railway's Free Plan Actually Includes (Verified Dec 2026)

Per Railway's [Free Plan](https://docs.railway.com/pricing/free-plan), [Pricing Plans](https://docs.railway.com/pricing/plans), and [Regions](https://docs.railway.com/reference/regions) documentation:

| Specification | Railway Free Plan | Railway 30-Day Trial *(new accounts)* | Railway Hobby *(paid entry)* |
|---|---|---|---|
| **Monthly cost** | **$0/month** (no credit card) | **$0** (one-time $5 grant for 30 days, no card) | **$5/month** (includes $5 usage credit) |
| **Monthly usage credit** | $5/month recurring *(resets monthly, no rollover)* | $5 one-time *(expires after 30 days)* | $5/month included, then metered usage |
| **Services / project** | 1 project, up to **3 services** | Up to 5 services | Up to 50 services |
| **Compute cap / service** | **1 vCPU / 0.5 GB RAM**, 1 replica | 2 vCPU / 1 GB RAM, 2 replicas | Up to 48 vCPU / 48 GB RAM, 6 replicas |
| **Storage limits** | **1 volume (0.5 GB)**, 1 bucket (10 GB), 1 GB ephemeral | 0.5 GB volume, 1 GB ephemeral | 5 GB volume, 100 GB ephemeral |
| **Idle behavior** | **Sleeps after 5–10 min** without outbound traffic (both containers & Postgres) | Always-on (does not sleep) | Always-on (or optional serverless sleep) |
| **Region selection (EU pinning)** | **No** — Railway picks the region for services without a volume | Yes (during 30-day trial only) | **Yes** — EU West Metal Amsterdam (`europe-west4-drams3a`) |
| **Custom domains (SSR/API containers)** | **No** (`*.up.railway.app` only; 1 custom domain allowed *only* for static Websites) | Yes | **Yes** |
| **Built-in Cron jobs** | **No** | Yes | **Yes** |
| **When $5 credit runs out** | **Services stop** until next billing cycle or upgrade | Trial ends, services stop; **Trial volumes deleted 30 days after expiry** | Usage beyond $5 is billed at standard rates |

*Resource rates drawn from the $5 credit (container workloads): RAM $10/GB-month, CPU $20/vCPU-month, Egress $0.05/GB, Volume Storage $0.15/GB-month. Static Websites served from Railway's CDN are free with unmetered bandwidth and zero container charges.*

### Five Hard Blockers on Railway Free for UG Market

1. **No EU region pinning (`europe-west4-drams3a` locked behind Hobby):**  
   Railway explicitly states that on the Free plan, **region choice is disabled** and Railway picks the region automatically for services without a volume. You cannot lock UG Market's Next.js app and PostgreSQL database to **EU West Metal (Amsterdam, Netherlands — `europe-west4-drams3a`)** until you upgrade to Hobby ($5/mo). For UG Market's NDPA 2023 cross-border transfer register (ss.41–43) and DPIA (s.28), an unpredictable hosting jurisdiction is a compliance blocker.
2. **No custom domains on container services:**  
   Option A runs a dynamic Next.js SSR + `/api/v1` server, not a purely static site. On Railway Free, container services are restricted to `*.up.railway.app` URLs — you cannot serve `ugmarket.ng` or `app.ugmarket.ng` directly without upgrading to Hobby.
3. **No built-in Cron jobs & the "outbound-sleep" trap:**  
   Scheduled ingestion and score recomputation jobs cannot use Railway Cron on Free. Worse, Railway's sleep trigger is **5–10 minutes without *outbound* traffic**: a Node/Drizzle background worker polling an `outbox` table or holding an open Postgres connection stays awake 24/7, burning the $5/mo credit early and causing **a hard service halt** until the next billing cycle.
4. **0.5 GB Postgres volume + no managed backups:**  
   Single-node Postgres on Free is capped at 0.5 GB with no automated backup/PITR tooling, failing the `PHASE_1_2_PLAN.md` backup-and-restore exit criterion unless supplemented externally.
5. **The 30-Day Trial illusion (and volume deletion risk):**  
   New Railway accounts start in a **30-day Trial** that temporarily enables region choice, custom domains, cron jobs, and always-on services. When the 30 days expire (or $5 is spent), **services stop**, dropping to Free loses EU pinning/custom domains/cron, and **stateful Trial volumes are deleted 30 days after expiry** if not migrated or upgraded. Additionally, unverified GitHub accounts are placed on a **Limited Trial** with restricted outbound network access.

**Bottom line:** Skip Railway Free for UG Market's EU launch. Keep Railway on the shortlist as your **first $5/month upgrade** (`Hobby` in `europe-west4-drams3a`) once you want an always-on Option A container + worker on one bill.

---

## 2. Recommended Strictly-$0/Month EU-Pinned Stack (Option A Compatible)

To honor **Option A** (single Next.js + TypeScript + Drizzle ORM + PostgreSQL codebase), **EU data residency**, and **$0/month spend**, separate stateless SSR compute from EU-pinned managed Postgres and EU-jurisdiction object storage.

```mermaid
flowchart TB
  User["Fans / Artists / Admin (Nigeria & Diaspora)"] --> CF["Cloudflare Free (DNS, Global CDN, TLS, Managed WAF, DDoS)"]
  CF --> App["Next.js App Router + /api/v1 (Compute Tier)"]
  App --> DB["Neon Free PostgreSQL (AWS Frankfurt: aws-eu-central-1)"]
  App --> R2["Cloudflare R2 Free (Strict EU Jurisdiction: eu)"]
  App --> Email["Resend Free (EU Dispatch: eu-west-1)"]
  App --> Sentry["Sentry Developer Free (EU Residency: Frankfurt)"]
  GHA["GitHub Actions Scheduled Cron (Free on Public Repo Marnin-A/Amplify)"] -->|"HMAC-Signed HTTPS"| App
  GHA -->|"Nightly Encrypted pg_dump"| R2
```

### Component-by-Component Recommended Stack ($0/Month)

| Layer | Recommended $0 Service | EU Region / Pinning | Verified Dec 2026 Free Allowance | Key Caveat / Guardrail |
|---|---|---|---|---|
| **Web + `/api/v1` (Phase 1–2 Pre-Revenue / Staging)** | **Vercel Hobby** | **Frankfurt (`fra1` / `eu-central-1`)** via `vercel.json` | 100 GB Fast Data Transfer, 10 GB Origin Transfer, 1M CDN req, 1M Function invocations, 4 Active CPU-hrs, 360 GB-hrs RAM, 300s max duration, 50 custom domains, 100 deploys/day | **Non-commercial personal use only** per Vercel ToS/Fair Use. Great for Phase 1–2 synthetic testing & staging; switch before monetizing or commercial launch (see §3). |
| **Web + `/api/v1` (Commercial $0 Launch Option)** | **Cloudflare Workers + `@opennextjs/cloudflare`** | Global edge (strict EU compute pinning requires Enterprise Regional Services; **DB & files remain EU-pinned**) | **100,000 req/day** (~3M/mo), unlimited free static assets, $0 egress, **commercial use explicitly allowed** | **3 MB gzipped Worker bundle cap** & **10 ms CPU time/request** on Free (tight for complex SSR + Drizzle; monitor bundle & CPU early, or budget $5/mo Workers Paid / Railway Hobby). |
| **PostgreSQL Database** | **Neon Free** | **Frankfurt (`aws-eu-central-1`)** — fixed at project creation | **1 GB storage/project** (upgraded Dec 2026 from 0.5 GB; 20 GB total), **100 CU-hours/project/mo** (= 400 hrs @ 0.25 CU / 1 GB RAM, autoscale to 2 CU / 8 GB RAM), 5 GB egress/project/mo, 100 projects, 10 branches/project, 6h instant PITR | Scales to zero after 5 min idle (~0.6–1.1s cold wake on first query); no scheduled backups on Free (mitigate with GitHub Actions `pg_dump` to R2, see §5). |
| **Private File / Evidence Storage** | **Cloudflare R2 Free** | **Explicit EU Jurisdiction (`eu`)** via `*.eu.r2.cloudflarestorage.com` | **10 GB-month** Standard storage, **1M Class A** writes/mo, **10M Class B** reads/mo, **$0 egress** | Requires a payment method on file to activate R2 even while staying at $0/mo (see §4 fallback if no card is available yet). |
| **Transactional Email** | **Resend Free** | **Ireland (`eu-west-1`)** sending dispatch | **3,000 emails/month**, **100 emails/day** (UTC reset), **3 verified custom domains**, 10 req/s, 30-day logs | Resend stores **account metadata & logs in the US** regardless of sending region (flag in NDPA DPIA, or use Mailgun EU / AWS SES EU if DPO requires EU log residency). |
| **Scheduled Jobs (Ingestion, Scoring, Outbox, Backups)** | **GitHub Actions Cron** *(public repo `Marnin-A/Amplify`)* | Standard GitHub-hosted runners | **Unlimited free minutes** on standard runners for public repositories | Auto-disables after **60 days without repo commits**; 5–15 min cron jitter; never print PII or expose secrets to fork PRs. *(Supplement with Vercel Schedules if on Vercel Hobby.)* |
| **DNS / WAF / Caching** | **Cloudflare Free** | Global edge with EU PoPs + Lagos/West Africa routing | Authoritative DNS, unmetered DDoS protection, Free Managed WAF ruleset, custom rules, TLS, edge caching | Cache public GET routes (`/api/v1/artists`, artist SSR pages) to slash Nigeria 3G/4G load times and protect Neon/compute quotas. |
| **Error Tracking & Uptime** | **Sentry Developer Free** | **Frankfurt EU Data Residency** *(free on all tiers)* | 1 user, **5,000 errors/mo**, 5M spans, 50 session replays, 5 GB logs, 1 uptime monitor | Select **EU (Frankfurt)** at org creation — region cannot be changed later; scrub PII in `beforeSend` per `BLUEPRINT.md §11.2`. |

**Total fixed monthly cost: $0.00/month.**

---

## 3. Hosting Compute Comparison (Next.js + TypeScript + Drizzle)

| Criterion | Vercel Hobby (`fra1`) | Cloudflare Workers + OpenNext (Free) | Render Free (Frankfurt `eu-central-1`) | Railway Free |
|---|---|---|---|---|
| **Monthly cost** | $0 | $0 | $0 | $0 ($5 recurring credit) |
| **EU region pinning** | **Yes** (`fra1` Frankfurt for serverless functions) | Partial (edge runs globally; Regional Services is Enterprise-only) | **Yes** (`eu-central-1` Frankfurt) | **No** (locked until Hobby $5/mo) |
| **Commercial use allowed?** | **No** (personal, non-commercial only per ToS/Fair Use) | **Yes** | **Yes** (subject to free-tier limits; Render advises non-production) | **Yes** (within limits) |
| **Custom domain + TLS** | Yes (50/project) | Yes (unlimited on Cloudflare DNS) | Yes (custom domains + managed TLS) | **No** for container services (`*.up.railway.app` only) |
| **Cold start / sleep** | Serverless warm/cold (~100–500 ms) | Zero/near-zero (~5–20 ms isolates) | **Spins down after 15 min idle → ~60s loading screen cold start** | Sleeps after 5–10 min idle (~1–5s wake) |
| **SEO / SSR impact** | Excellent (native Next.js App Router, ISR, image opt) | Very good (App Router, SSR, ISR via `@opennextjs/cloudflare`) | **Poor on Free**: returns `robots.txt: Disallow: /` while spun down! | Acceptable when awake, fails hard when $5 runs out |
| **Compute / runtime limits** | 300s max duration, 4 CPU-hrs/mo, 360 GB-hrs RAM, 100 GB bandwidth | **10 ms CPU/req**, 128 MB RAM, **3 MB gzipped bundle**, 50 subrequests/req, 100k req/day | 750 instance hrs/mo, 512 MB RAM, ephemeral FS, no pre-deploy migrations, outbound traffic suspension risk | 1 vCPU / 0.5 GB RAM, stops hard at $5 usage |
| **Built-in scheduled jobs** | Yes: Legacy Cron (100 jobs, 1×/day) or **Vercel Schedules** (up to every 15 min, 15m jitter) | Yes: Cron Triggers (subject to 10 ms CPU on Free) | No free cron jobs (paid only) | **No** (Hobby+ only) |
| **Verdict for UG Market** | **Best for Phase 1–2 pre-revenue, staging & synthetic testing** | **Best $0 path for commercial public launch** *(if bundle stays <3 MB & CPU <10 ms)* | **Avoid for public SEO site** (60s cold starts + `Disallow: /` hurt Nigerian mobile fans & indexing) | **Avoid on Free** (no EU pin, no custom domain); **Top $5/mo upgrade target** |

### Practical Recommendation for Compute Across Phases
- **Now (Phase 1–2, synthetic data, pre-revenue prototype & staging):** Deploy on **Vercel Hobby** pinned to `fra1` (Frankfurt) in `vercel.json` (`"regions": ["fra1"]`). You get first-class Next.js App Router preview deployments per PR (`BLUEPRINT.md §12.2`), 300s route timeouts, Drizzle compatibility with standard Node.js runtime, and zero adapter friction.
- **Before any commercial/revenue-bearing public launch:** Either (a) deploy to **Cloudflare Workers + OpenNext** (test bundle size <3 MB gzipped & CPU <10 ms, or upgrade to Workers Paid at **$5/mo** for 10 MB bundle & 5 min CPU), **OR** (b) move the containerized Next.js monolith + background worker to **Railway Hobby ($5/mo, Amsterdam `europe-west4-drams3a`)**, which aligns 100% with `BLUEPRINT.md §6.2` Option A and eliminates serverless connection-pooling headaches.

---

## 4. Managed PostgreSQL & Storage Comparison (EU-Pinned)

### PostgreSQL Providers Compared (Dec 2026)

| Criterion | Neon Free **(Recommended)** | Supabase Free *(Runner-up)* | Render Free Postgres *(Avoid)* | Railway Free Postgres *(Avoid for EU)* |
|---|---|---|---|---|
| **EU Region** | **AWS Frankfurt (`aws-eu-central-1`)** | Frankfurt (`eu-central-1`), Ireland (`eu-west-1`), Paris, Stockholm | Frankfurt (`eu-central-1`) | **Not selectable on Free** |
| **Database permanence** | **Permanent** on AWS regions *(Note: 90-day inactive deletion applies only to Neon's deprecated Azure regions)* | Permanent data, but **pauses after 7 days of inactivity** (manual unpause required) | **EXPIRES 30 DAYS AFTER CREATION** (+14-day grace, then permanently deleted!) | Stops when $5 credit runs out; Trial volumes deleted 30 days after expiry |
| **Storage cap** | **1 GB/project** (20 GB account total) | 500 MB DB (2 GB fixed disk) | 1 GB fixed | 0.5 GB volume |
| **Compute & idle behavior** | **100 CU-hours/project/mo** (400 hrs @ 0.25 CU / 1 GB RAM; autoscale to 2 CU / 8 GB RAM); auto-wakes from 5-min sleep in ~0.6–1.1s | Shared nano compute; stays awake until 7-day pause | Shared free compute | Sleeps after 5–10 min idle; counts against shared $5 credit |
| **Environments (Prod + Staging)** | **100 free projects** + 10 branches/project (separate prod & staging projects with isolated quotas!) | Only **2 active projects** total | Only **1 Free Postgres** per workspace | Max 3 services total in 1 project |
| **Egress** | 5 GB/project/mo | 5 GB/mo | Metered | Shared $5 credit ($0.05/GB) |
| **Backups / PITR on Free** | **6-hour instant PITR** + 1 manual snapshot | **None** | **None** | **None** |
| **Drizzle + Serverless Pooling** | Native HTTP/WebSocket driver (`@neondatabase/serverless`) + built-in PgBouncer pooler (IPv4 & IPv6) | Requires Supavisor transaction pooler for IPv4 serverless (direct host is IPv6-only) | No managed connection pooling on Free | Standard TCP inside Railway private network |

**Why Neon Free (`aws-eu-central-1`) wins cleanly:**
- **Zero 30-day cliff** (unlike Render) and **zero 7-day manual-unpause outage** (unlike Supabase).
- **100 separate projects** let UG Market isolate `ug-market-prod` and `ug-market-staging` (synthetic only, per `BLUEPRINT.md §12.1`) with separate 100 CU-hour and 5 GB egress budgets — plus instant database branching for Drizzle migration testing and PR previews.
- **1 GB Postgres storage** easily holds tens of thousands of artists and millions of immutable `metric_snapshots` rows for the first year+.
- **Operational tip:** Set client/Drizzle connection timeouts ≥5s so the first query after 5 minutes of inactivity cleanly waits through Neon's ~0.7–1.1s scale-to-zero cold wake.

### Object Storage & Email Nuances (Dec 2026)

- **Cloudflare R2 Free (`eu` Jurisdiction):**
  - Free tier: **10 GB-month** Standard storage, **1,000,000 Class A** (writes/lists) ops/mo, **10,000,000 Class B** (reads) ops/mo, **$0 egress** forever.
  - Create the private evidence bucket with strict EU jurisdiction (immutable after creation):
    ```bash
    npx wrangler r2 bucket create ug-market-evidence-prod --jurisdiction eu
    ```
  - Access via standard S3 SDK (`@aws-sdk/client-s3`) pointed at `https://<ACCOUNT_ID>.eu.r2.cloudflarestorage.com` using short-lived presigned upload/download URLs (`BLUEPRINT.md §11.2`).
  - *Billing note (verified Dec 2026):* Cloudflare R2's Standard storage rate above the free 10 GB-month tier increases from $0.015 to **$0.0185/GB-month** starting 1 January 2027 (free tier unchanged; egress remains $0). Activating R2 in the Cloudflare dashboard requires a payment method on file even if you spend $0.
  - *No-card temporary fallback (Phase 1–2 synthetic only):* **Neon Object Storage** includes **5 GB/project free** in `aws-eu-central-1` (Frankfurt) with no card required (shares the project's 5 GB monthly egress quota). Migrate to R2 before onboarding real artist uploads so egress stays $0.
- **Resend Free (Email) + EU Data Residency Caveat:**
  - Free tier: **3,000 emails/month**, **100 emails/day** (UTC midnight reset), **3 verified custom domains**, 10 req/s, 30-day data retention.
  - Supports **Ireland (`eu-west-1`)** dispatch on Free. **Important NDPA DPIA caveat:** Per [Resend's Regions docs](https://resend.com/docs/dashboard/domains/regions), choosing `eu-west-1` routes outbound delivery through Ireland, **but account metadata, email logs, and API records remain stored in the United States**.
  - *Mitigation:* Minimize PII in transactional email bodies/subjects (never include phone numbers or sensitive evidence links), record Resend's US log storage in the NDPA cross-border transfer register, OR substitute **Mailgun Free (EU region `api.eu.mailgun.net`, 100/day, message data kept in EU)** / **Amazon SES (`eu-central-1` Frankfurt)** if your DPO requires strict EU log residency.

---

## 5. Scheduled Jobs, Nightly Backups & Restore Drill at $0/Month

`PHASE_1_2_PLAN.md` requires scheduled ingestion/scoring hooks, an `outbox` dispatcher, automated backups, and a tested **restore drill** before exiting Phase 2. Because neither Neon Free (6h PITR only) nor Railway Free provides automated backups or cron, use **GitHub Actions on public repo `Marnin-A/Amplify`**:

1. **Free Quota:** Standard GitHub-hosted Linux runners are **free and unlimited on public repositories** ([GitHub Actions billing docs](https://docs.github.com/en/actions/concepts/billing-and-usage)).
2. **Pattern A — Signed Ingestion & Scoring Cron:**
   - Schedule daily/weekly workflows (`.github/workflows/ingest-and-score.yml`) that `POST` to `/api/v1/internal/cron/*` with an HMAC-SHA256 signature + timestamp + `Idempotency-Key` stored in GitHub Actions Encrypted Secrets.
   - Store `ingestion_runs` idempotency keys in Postgres so retries never duplicate `metric_snapshots`.
   - *Alternative on Vercel Hobby:* Use **Vercel Schedules** (up to once every 15 minutes with 15-min jitter, replacing legacy once-daily Cron Jobs) to drain the `outbox` table while GitHub Actions handles longer-running batch jobs (>300s).
3. **Pattern B — Automated Nightly Encrypted Backups (`pg_dump` → EU R2):**
   - Nightly GitHub Actions workflow connects to Neon's direct endpoint (`aws-eu-central-1`), runs `pg_dump --format=custom`, encrypts the dump symmetrically with `age` (key in GitHub Secrets + offline founder vault), and uploads to a dedicated private `ug-market-backups-prod` EU R2 bucket with a 30-day R2 object lifecycle rule.
   - **Phase 2 Restore Drill:** Provision a temporary Neon child branch (free — 10 branches/project), download the latest encrypted backup from R2, decrypt, `pg_restore` into the test branch, verify row counts & checksums, and delete the test branch. Document the drill timestamp to pass the Phase 2 exit criterion (`PHASE_1_2_PLAN.md` §2.6).
4. **Two Critical GitHub Actions Guardrails for Public Repos:**
   - **60-day inactivity auto-disable:** GitHub automatically disables scheduled workflows on public repositories after **60 days with no commits** ([GitHub Docs](https://docs.github.com/actions/managing-workflow-runs/disabling-and-enabling-a-workflow)). Add a monthly calendar reminder or an external uptime check on `/api/v1/health` (checking last successful `ingestion_runs` freshness timestamp per `BLUEPRINT.md §12.3`) so a disabled cron never goes unnoticed.
   - **Secret hygiene:** Never use `pull_request_target` with untrusted fork checkouts, and never echo database payloads or applicant PII into public GitHub Actions run logs (all logs on a public repo are publicly readable!). Run sensitive PII-touching jobs as authenticated HTTPS calls to the EU app server so PII never enters a US GitHub Actions runner at all.

---

## 6. NDPA 2023 Compliance & EU Data Residency Checklist (For the DPIA)

Using EU-pinned free tiers improves residency posture, **but EU location alone does not equal NDPA compliance** (`BLUEPRINT.md §11.1`). Record the following in the Gate 1 DPIA & vendor transfer register:

| Vendor | Data Stored / Processed | Physical Location | DPIA / Cross-Border Transfer Note (NDPA ss.41–43) |
|---|---|---|---|
| **Neon (Free)** | Relational DB (synthetic in Phase 1–2; artist/fan PII later) | **Frankfurt, EU (`aws-eu-central-1`)** | Neon is a US company (Databricks) hosting on AWS EU. Formal compliance attestations (GDPR/SOC 2) & SLAs are bundled on **Scale**; review Neon's standard DPA with DPO before collecting real PII. |
| **Cloudflare R2 (`eu`) + CDN/WAF** | Evidence files (EU), HTTP transit (global edge) | **Strict EU jurisdiction (`eu`)** for stored objects | Set `--jurisdiction eu` at bucket creation; enforce private buckets, 10 MB cap, no SVG, checksums, and `retention_until` deletion (`BLUEPRINT.md §11.2`). |
| **Vercel Hobby (`fra1`)** | App SSR compute & 1h runtime logs | **Frankfurt, EU (`fra1`)** | Non-commercial ToS restriction; scrub PII from logs; migrate to commercial plan/provider before production commercial launch. |
| **Resend (Free)** | Magic-link & notification emails | Dispatch via **Ireland (`eu-west-1`)**; **logs/metadata stored in US** | Document US log transfer in DPIA or swap to Mailgun EU / AWS SES `eu-central-1`. |
| **Sentry (Developer Free)** | Error traces & anonymized performance spans | **Frankfurt, EU** *(must pick EU at org creation)* | Strip emails, IPs, tokens, and artist payloads in SDK `beforeSend`. |
| **GitHub Actions** | Cron trigger only (no PII) | US/global runners | Trigger signed HTTP endpoints only; keep database dumps encrypted and keep PII strictly out of workflow logs on public repos. |

---

## 7. Migration & Upgrade Trigger Table ($0 → Paid)

Stay strictly at **$0/month** until a real, measured threshold is crossed (`BLUEPRINT.md §13.5`). Because the Option A codebase uses standard Next.js, Drizzle ORM, S3-compatible storage, and PostgreSQL, **every layer below upgrades or swaps without rewriting domain logic**:

| Trigger Condition | What Breaks / Hits Limit on $0 Stack | Recommended Next Upgrade | Expected Monthly Cost |
|---|---|---|---|
| **Commercial public launch** *(any revenue, ads, paid promos, or commercial entity production)* | Vercel Hobby ToS prohibits commercial use | **Option 1 (leanest Option A monolith):** Move Next.js + Drizzle + worker + cron to **Railway Hobby** pinned to Amsterdam (`europe-west4-drams3a`)<br>**Option 2 (edge-first):** **Cloudflare Workers Paid** (`@opennextjs/cloudflare`, 10M req, 10 MB bundle, 5 min CPU)<br>**Option 3 (native Next.js):** **Vercel Pro** (1 deploying seat + $20 credit) | **$5/mo** (Railway Hobby)<br>**$5/mo** (Workers Paid)<br>**$20/mo** (Vercel Pro) |
| **Always-on background worker or `>1` service / zero cold-start SSR** | Serverless timeouts or `outbox` polling | **Railway Hobby** (`europe-west4-drams3a` Amsterdam, always-on containers, built-in Cron, custom domains, 5 GB volumes) | **$5–$15/mo** (flat $5 includes $5 usage) |
| **Database > 1 GB, > 100 CU-hrs/mo, > 5 GB egress, or need >6h PITR / automated backups** | Neon Free pauses compute on CU/egress cap or rejects writes at 1 GB | **Neon Launch** (pay-as-you-go, no minimum fee: $0.106/CU-hr, $0.35/GB-mo, 500 GB egress, 7-day PITR, automated backup schedules, protected branches) | **~$3–$25/mo** (light–medium startup usage) |
| **Formal GDPR/SOC 2 compliance attestations, IP allowlists, PrivateLink, or DB SLA needed** | Neon Free/Launch lack Scale compliance bundle & uptime SLA | **Neon Scale** ($0.222/CU-hr, 30-day PITR, SOC 2/ISO/GDPR/SLA) or managed EU Postgres (e.g., AWS RDS `eu-central-1`) | **~$50–$150/mo** |
| **Email volume > 100/day (3,000/mo) or DPO requires EU email log residency** | Resend Free hard daily cap (100/day) or US log storage | **Resend Pro** ($20/mo, 50k/mo, no daily cap) OR **Amazon SES `eu-central-1`** ($0.10 per 1,000 emails, strict EU processing) | **$0.50–$20/mo** |
| **Evidence storage > 10 GB or > 1M writes / 10M reads per month** | Cloudflare R2 Free tier exceeded | Stay on **Cloudflare R2 Pay-as-you-go** ($0.0185/GB-mo from 2027, $4.50/M Class A, $0.36/M Class B, **$0 egress**) | **$1–$10/mo** |
| **> 1 developer needing Sentry access or > 5,000 errors/mo** | Sentry Developer Free caps at 1 seat & 5k errors | **Sentry Team** (EU Frankfurt) | **$26/mo** |
| **Scale ceiling (`BLUEPRINT.md §6.6`):** >10k MAU, >100 req/s sustained, >500 artists/day ingestion, or enterprise SLAs | Single PaaS monolith ceiling | Migrate cleanly to **Option C — Scale-Ready Container Platform** (dedicated API, Redis/BullMQ workers, multi-AZ EU Postgres) | **$80–$300+/mo** |

---

## 8. Sources (Verified 23 December 2026)

| Vendor / Topic | Primary Documentation URL |
|---|---|
| Railway Free Plan & Trial retention | https://docs.railway.com/pricing/free-plan |
| Railway Pricing Plans & Resource Rates | https://docs.railway.com/pricing/plans |
| Railway Regions (`europe-west4-drams3a`) | https://docs.railway.com/reference/regions |
| Vercel Hobby Plan limits & Fair Use | https://vercel.com/docs/plans/hobby |
| Vercel Regions (`fra1` Frankfurt) | https://vercel.com/docs/regions |
| Vercel Schedules & Legacy Cron Jobs | https://vercel.com/docs/schedules & https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing |
| Neon Plans (1 GB Free, Launch, Scale) | https://neon.com/docs/introduction/plans |
| Neon Regions (`aws-eu-central-1` Frankfurt) | https://neon.com/docs/introduction/regions |
| Neon Azure Regions Deprecation *(90-day inactive scope)* | https://neon.com/docs/import/azure-regions-deprecation |
| Supabase Pricing & Free Plan | https://supabase.com/pricing |
| Render Free Instances & 30-Day Postgres Expiry | https://render.com/docs/free |
| Cloudflare Workers Limits & OpenNext | https://developers.cloudflare.com/workers/platform/limits/ & https://developers.cloudflare.com/workers/platform/pricing/ |
| Cloudflare R2 Pricing (incl. 2027 rate notice) | https://developers.cloudflare.com/r2/pricing/ |
| Cloudflare R2 Data Location (`eu` jurisdiction) | https://developers.cloudflare.com/r2/reference/data-location/ |
| Resend Pricing, Quotas & Regions (`eu-west-1` vs US logs) | https://resend.com/pricing · https://resend.com/docs/knowledge-base/account-quotas-and-limits · https://resend.com/docs/dashboard/domains/regions |
| GitHub Actions Free Public Runners & 60-Day Cron Rule | https://docs.github.com/en/actions/concepts/billing-and-usage · https://docs.github.com/actions/managing-workflow-runs/disabling-and-enabling-a-workflow |
| Sentry Pricing & EU (Frankfurt) Data Residency | https://docs.sentry.io/pricing/ · https://blog.sentry.io/3m-dollar-dropdown/ |
