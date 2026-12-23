# UG Market — Data Privacy Impact Assessment (DPIA)

> **DRAFT FOR LEGAL & CERTIFIED DPO REVIEW — NOT LEGAL ADVICE**  
> Prepared pursuant to **Section 28 of the Nigeria Data Protection Act 2023 (NDPA)** and **Article 28 of the NDPC General Application and Implementation Directive 2025 (GAID 2025)**. Under GAID Art. 28(4) & Art. 28(12), a mandatory DPIA must be vetted and signed by an NDPC-certified Data Protection Officer (DPO) before the covered high-risk processing begins (specifically before **Gate 2** provisional public scoring and **Gate 3** Phase 4 fan accounts). All bracketed fields (`[LIKE THIS]`) require verification and sign-off by legal counsel and the designated DPO.

---

## Document Control & Assessment Metadata

| Field | Value |
|---|---|
| **DPIA Reference ID** | `[DPIA-UGM-2026-001]` |
| **Data Controller** | `[LEGAL ENTITY NAME]` (trading as **UG Market**, repo `Marnin-A/Amplify`) |
| **CAC Registration No.** | `[CAC NUMBER]` |
| **Assessment Date** | 23 December 2026 |
| **Document Version** | `v1.0-draft` |
| **Scope of Assessment** | Phase 1–2 Foundation (artist intake, claims, Grade C/A evidence uploads, admin review, EU free-tier hosting, synthetic public demo) + Phase 3 Provisional Scoring Bridge (Choice B) + Forward Risk Screening for Phase 4 Fan Accounts |
| **Out of Scope (Requires Separate DPIA)** | Phase 5 Commercial Licensed Data Provider ingestion (addendum required upon contract signature); Phase 6 Payments, Funding, Wallets & KYC/AML (blocked by Gate 4 legal opinion + dedicated high-risk DPIA) |
| **Mandatory DPIA Triggers (NDPA s.28 & GAID Art. 28(3))** | 1. **Cross-border personal data transfers** (Nigeria ↔ European Union cloud infrastructure);<br>2. **Scoring / evaluation / profiling** of identifiable natural persons (artists via Provisional UG Signal Score in Phase 3);<br>3. **Systematic collection & aggregation** of artist performance evidence and verification records. |
| **Designated DPO (Vetting & Sign-Off)** | `[DPO FULL NAME]` (`[DPO EMAIL]`, `[NDPC DPO CERTIFICATION REF]`) |
| **Project / Operations Owner** | Two founders — **Dev Co-founder** (`[DEV CO-FOUNDER FULL NAME]`: Builder Lead & Ops/Incident Tech Lead) and **Legal Co-founder** (`[LEGAL CO-FOUNDER FULL NAME]`: Legal/Privacy & Artist-Review Compliance Lead) |
| **Related Documents** | [Privacy Notice](./PRIVACY_NOTICE.md) · [DPO Designation & Audit Checklist](./DPO_DESIGNATION.md) · [Data Rights Register v1](./RIGHTS_REGISTER.md) · [Architecture & Launch Decisions](../DECISIONS.md) · [System Blueprint](../BLUEPRINT.md) |

---

## 1. Systematic Description of the Processing Operations

### 1.1 Product & Architecture Context (Locked Gate 1 Posture)

**UG Market** is a Nigeria-focused music discovery and artist-signal transparency platform for underground and emerging artists. Based on locked Gate 1 decisions recorded in [`docs/DECISIONS.md`](../DECISIONS.md):

1. **Architecture — Option A (Lean Launch):** Single TypeScript/Next.js modular monolith + Drizzle ORM + Managed PostgreSQL + private S3-compatible object storage + lightweight background worker/cron.
2. **Hosting Region & Budget — EU Region, Strictly Free Plans (\$0/month for now):** All production databases and uploaded evidence files are pinned to **European Union** cloud regions (Frankfurt, Germany and/or Dublin, Ireland) on free tiers:
   - **Web / SSR / API:** Vercel Hobby (`fra1` Frankfurt, EU) and/or Cloudflare Edge/WAF. *(Railway Free is excluded because it does not support EU region pinning.)*
   - **PostgreSQL Database:** Neon Free (`eu-central-1` Frankfurt) or Supabase Free (EU Frankfurt/Ireland).
   - **Evidence Object Storage:** Cloudflare R2 Free with explicit **EU jurisdiction pinning** (private bucket, signed URLs).
   - **Transactional Email:** Resend Free (EU — Ireland `eu-west-1` where supported; DPA verified prior to production).
   - **Scheduled Jobs:** GitHub Actions cron (public repository) / Vercel Cron invoking authenticated HTTPS worker endpoints.
3. **Seed Data Ruling — Synthetic Data Only:** Public demo views use **clearly labelled synthetic fictional Nigerian underground artists** (`data_source: "synthetic-demo"`). The manually archived 8-artist Spotify snapshot (3 December 2026) is **not** displayed publicly in production.
4. **Data Path — Both:** Bootstrap immediately with artist-consented Grade C/A first-party evidence (`ManualEvidenceAdapter`), add low/no-cost official APIs only where cleared by the [Data Rights Register](./RIGHTS_REGISTER.md), and pursue a licensed commercial provider (Chartmetric, Soundcharts, or Viberate) later once written public-display and derivative rights are signed.
5. **Public Score at Launch — Choice B (Provisional Only):** The **UG Signal Score** remains hidden (`score: null`, `status: "insufficient_data"`) throughout Phase 2 and until an artist has **≥ 2 comparable human-reviewed snapshots at least 21 days apart** and **≥ 60% pillar weight coverage**. Grade C scores display strictly as **`Provisional (self-reported)`** and are **excluded from headline leaderboards**.

### 1.2 Data Subjects, Personal Data Categories & Estimated Volumes

| Data Subject Category | Personal Data Processed (`BLUEPRINT.md` §7.1 Tables) | Phase 2 Est. Volume (6 mo) | Phase 3 Est. Volume (6 mo) | Phase 4 Est. Volume (6 mo — Future) |
|---|---|---|---|---|
| **Artist Applicants & Claimed Artists** | Stage name, contact email, optional phone/WhatsApp, city, genre, bio, platform handles/IDs (`artists`, `artist_platform_accounts`, `applications`), uploaded creator-dashboard screenshots/exports (`evidence_files`), consent records (`consents`), dispute tickets (`corrections`). | 20 – 150 | 50 – 400 | 150 – 1,000 |
| **Reviewers & Administrators** | Name, email, role (`reviewer` / `admin`), TOTP MFA status (`users`), append-only actions and `ip_hash` (`audit_logs`). | 1 – 5 | 2 – 10 | 3 – 15 |
| **Public Visitors (Unauthenticated)** | Transient IP address at WAF/edge for rate limiting; hashed IP in abuse/application logs; zero ad trackers or personal profiles. | 500 – 5,000 visits | 2,000 – 15,000 visits | 5,000 – 50,000 visits |
| **Fans (Future Phase 4 — Gated by Gate 3)** | Email (magic-link auth), display name, optional avatar, watchlists, non-financial XP/badges, opt-in digest preferences (`users`, `fan_profiles`, `watchlists`, `fan_actions`). | **0 (Deferred)** | **0 (Deferred)** | 1,000 – 10,000+ *(triggers NDPA EHL/UHL DCPMI thresholds)* |

> **Special Categories Excluded:** No NDPA s.30 sensitive personal data (health, biometrics, religion, ethnicity), no BVN/NIN, and no bank/payment card details are intentionally collected in Phases 1–4.

---

## 2. Data Flow Mapping (Nigeria ↔ EU)

### 2.1 End-to-End Processing & Transfer Architecture

```text
 [1] Artist / Applicant (Nigeria)
          │  HTTPS (TLS 1.2+/1.3)
          ▼
 [2] Cloudflare Edge DNS / WAF  ──►  [3] Vercel EU (Frankfurt fra1) — Next.js App & /api/v1
                                              │
            ┌─────────────────────────────────┼─────────────────────────────────┐
            │ TLS (encrypted)                 │ Pre-signed short-lived URL      │ TLS API
            ▼                                 ▼                                 ▼
 [4] Managed Postgres (EU)         [5] Cloudflare R2 (EU)            [6] Resend (EU)
     Neon eu-central-1 /               Private Bucket:                   Transactional email
     Supabase EU                       evidence_files (<=10 MB,          (receipts, review notices,
     (users, applications,             PNG/JPEG/WebP/PDF only,           magic-link auth)
      artists, snapshots,              checksum + retention_until)               │
      consents, audit_logs)                   ▲                                  ▼
            ▲                                 │                         Artist Inbox (Nigeria)
            │ Authenticated + TOTP MFA        │ Short-lived preview URL
            └─────────────┐      ┌────────────┘
                          │      │
                  [7] Reviewer / Admin (Nigeria)

 [8] Scheduled Worker / Cron (GitHub Actions / Vercel Cron) ──► Signed HTTPS trigger ──►
     [3] EU API Worker ──► Rights-Gated Official APIs (YouTube Data API v3 / MusicBrainz — Phase 3+)
                       ──► EU Postgres (append-only metric_snapshots + purge expired files/applications)
```

### 2.2 Cross-Border Transfer Inventory (NDPA ss.41–43 & GAID Art. 45)

| Flow ID | Transfer Route | Vendor / Processor | Data Transferred | Primary Legal Safeguard (NDPA ss.41–42 / GAID Art. 45) | Supplementary Basis (NDPA s.43) | Pre-Launch Verification Action |
|---|---|---|---|---|---|---|
| **XF-01** | Nigeria → EU (Frankfurt / Ireland) | Neon or Supabase (PostgreSQL) | Applicant contact PII, artist profiles, consent records, `audit_logs` | EU GDPR statutory regime + written DPA (NDPA s.29(2)) + SCCs / NDPC CBDTI | s.43(1)(a) explicit informed consent & s.43(1)(b) contractual necessity | Verify EU region lock in project settings; execute DPA; confirm backup storage remains in EU. |
| **XF-02** | Nigeria → EU (R2 EU Jurisdiction) | Cloudflare R2 | Artist dashboard screenshots / exports (`evidence_files`) | EU GDPR statutory regime + R2 EU jurisdiction setting + written DPA + SCCs / CBDTI | s.43(1)(a) explicit informed consent | Verify R2 bucket created with explicit `eu` jurisdiction hint; disable public access; verify signed URL expiry (≤ 15 min). |
| **XF-03** | Nigeria ↔ EU (Frankfurt / Edge) | Vercel (`fra1`) & Cloudflare WAF/DNS | Transient HTTPS request metadata, form payloads, session cookies | EU GDPR statutory regime (compute pinned to `fra1`) + written DPA + SCCs / CBDTI | s.43(1)(b) contractual necessity | Configure `vercel.json` function region to `fra1`; confirm zero PII in Vercel/Cloudflare access logs. |
| **XF-04** | EU → Nigeria (via EU mail relay) | Resend | Recipient email address, artist name, notification text, magic-link token | EU GDPR regime + written DPA + TLS mail delivery | s.43(1)(b) contractual necessity | Confirm Resend EU region availability on free plan (or document US subprocessor transfer safeguard with counsel if free plan routes via US). |
| **XF-05** *(Optional)* | EU → EU (`de.sentry.io`) | Sentry (EU) | Stack traces, request IDs (PII scrubbed prior to send) | EU GDPR regime + written DPA + client/server PII scrubber | N/A (PII scrubbed before egress) | Enable `sendDefaultPii: false` and custom `beforeSend` redaction; select EU ingestion endpoint. |

> **Counsel Verification Point (XF-04 & Cloudflare Edge):** On strictly free tiers, legal counsel and the builder must verify before production whether Resend's free plan pins email processing to EU (`eu-west-1`) or routes through US servers, and document Cloudflare's global edge routing (where TLS terminates at the nearest PoP, such as Lagos or Europe, before forwarding to EU origin). If any non-EU transit/processing occurs, record the exact transfer basis under NDPA ss.41–43 and update [`PRIVACY_NOTICE.md`](./PRIVACY_NOTICE.md) Section 6–7 prior to Gate 1 exit.

---

## 3. Necessity, Proportionality & Data-Protection-by-Design Assessment

### 3.1 Necessity & Data Minimisation (NDPA s.24(1)(c))

| Question | Assessment |
|---|---|
| **Why is each personal data field necessary?** | Artist contact email is required to verify profile ownership, send application/dispute decisions, and support DSRs. Phone/WhatsApp is strictly **optional** (included because Nigerian independent artists frequently coordinate over WhatsApp). Platform URLs/IDs are required for unambiguous entity resolution. Evidence files are required because Spotify/Boomplay/Audiomack do not offer free public APIs with public-display rights. |
| **Could the same goal be achieved with less personal data?** | Yes — and we have already cut unnecessary fields: no BVN, NIN, government ID, legal home address, or financial account details are collected; browsing requires zero login; public demo uses synthetic artists; IP addresses are hashed (`ip_hash`) in `consents` and `audit_logs` rather than stored raw. |
| **How is storage limitation enforced?** | Rejected applications purge PII on a `[90-day]` schedule; evidence files carry mandatory `retention_until` timestamps (default `[12 months]` or `[30 days]` post-rejection/withdrawal) enforced by automated worker deletion; server logs scrub PII and roll off after `[30 days]`. |

### 3.2 Lawful Basis & Automated Profiling Safeguards (NDPA ss.25–26, 37)

- **Consent quality (NDPA s.26):** Artist intake and evidence upload require active, unticked consent checkboxes linked to a versioned Privacy Notice (`consents` table records `purpose`, `version`, `granted_at`, `withdrawn_at`, `ip_hash`). Consent can be withdrawn without penalty.
- **No solely automated legal/significant decisions (NDPA s.37):**
  - Grade C/A evidence requires **human reviewer verification** before entering `metric_snapshots`.
  - Choice B **hides** the score below 60% coverage or fewer than 2 comparable snapshots ≥ 21 days apart.
  - Provisional scores are excluded from headline leaderboards, show full pillar breakdowns and receipts, carry explicit "not a valuation / not artist worth" disclaimers, and support correction tickets with appeals plus an unconditional **Right to be Unranked**.
- **Consultation:** Before Gate 2 provisional score activation, UG Market will consult an artist advisory group on score wording, labels, and dispute fairness (`BLUEPRINT.md` §4.3).

---

## 4. Risk Register

### Scoring Scale

- **Likelihood (L):** `1` Rare · `2` Unlikely · `3` Possible · `4` Likely · `5` Almost Certain
- **Severity / Impact on Data Subjects (S):** `1` Minimal · `2` Minor · `3` Moderate · `4` Significant · `5` Severe
- **Risk Rating (L × S):** `1–4` **Low** · `5–9` **Medium** · `10–15` **High** · `16–25` **Critical**

| Risk ID | Risk Category & Threat Scenario | Potential Impact on Data Subjects | Inherent (L × S) | Technical & Organisational Mitigations | Residual (L × S) | Owner | Target Gate / Phase |
|---|---|---|---|---|---|---|---|
| **R-01** | **PII Exposure or Oversharing in Artist Applications & Evidence Uploads**<br>Artists upload unredacted dashboard screenshots/PDFs containing personal phone numbers, home addresses, bank/royalty payout numbers, or third-party collaborator PII; or an upload bucket is accidentally left public or vulnerable to IDOR/XSS (e.g., malicious SVG). | Unauthorised disclosure of private contact or financial details; identity theft; harassment; reportable NDPA s.40 breach. | **4 × 4 = 16 (Critical)** | • Upload UI warns artists to crop/redact personal financial details before uploading.<br>• Private Cloudflare R2 EU bucket (public access disabled); short-lived cryptographically signed upload/download URLs (≤ 15 min).<br>• Strict 10 MB size cap; PNG/JPEG/WebP/PDF allowlist only (**SVG & executables blocked**); SHA-256 checksum + malware scan.<br>• Server-side object ownership & RBAC checks (prevents IDOR).<br>• Mandatory `retention_until` date + automated purge; rejected application PII purged after `[90 days]`.<br>• Never expose applicant `email` or `phone` on public API routes. | **2 × 3 = 6 (Medium)** | Dev Co-founder (Builder Lead) + Legal Co-founder (Artist-Review Compliance Lead) | Phase 2 (before public intake) |
| **R-02** | **Provisional Score Fairness, Misrepresentation, Gaming & Disputes**<br>Self-reported Grade C metrics are forged, stale, or incomparable; small/underground artists are ranked unfairly against mainstream acts; fans/promoters misinterpret a provisional score as a naira valuation or career verdict; artists ranked publicly without notice or recourse. | Reputational harm, booking/career disadvantage, loss of artist trust, NDPA s.24(1)(e) accuracy & s.37 automated-profiling complaints, defamation/dispute exposure. | **4 × 4 = 16 (Critical)** | • **Choice B gate:** Score hidden (`insufficient_data`) until ≥ 2 comparable human-reviewed snapshots ≥ 21 days apart and ≥ 60% coverage.<br>• Grade C strictly labelled **`Provisional (self-reported)`** and **excluded from headline leaderboards**.<br>• Declared Nigerian cohort normalisation (`log1p`, 5th/95th winsorisation); missing data never becomes zero.<br>• Immutable `metric_snapshots` + `supersedes_id` + versioned `score_models` + full pillar/source receipts.<br>• Anti-gaming anomaly flags + mandatory human review before leaderboard inclusion.<br>• Explicit disclaimers ("Not a monetary valuation"); **Right to be Unranked** opt-out; `/api/v1/artist/corrections` dispute & appeal workflow; artist notification prior to public score activation. | **2 × 2 = 4 (Low)** | Legal Co-founder (Artist-Review Compliance) + Dev Co-founder | Phase 2–3 (Gate 2) |
| **R-03** | **Cross-Border Data Transfers (Nigeria ↔ EU) & Free-Tier Region Drift**<br>Personal data of Nigerian artists/users is inadvertently hosted outside the EU (e.g., Railway Free lacks EU pinning; free-tier email relay routes via US) or transferred without executed DPAs, documented NDPA ss.41–43 safeguards, or transparent user notice. | Unlawful international data transfer under NDPA ss.41–43; NDPC enforcement orders/penalties; loss of statutory protection over foreign-hosted PII. | **4 × 3 = 12 (High)** | • Exclude Railway Free from production; pin Postgres (Neon/Supabase EU), R2 (EU jurisdiction), and Vercel (`fra1`) strictly to EU regions.<br>• Verify Resend EU region pinning (or document US transfer safeguard before go-live).<br>• Execute written DPAs (NDPA s.29(2)) + SCCs/CBDTIs with every subprocessor prior to Phase 2 production.<br>• Disclose EU hosting clearly in [`PRIVACY_NOTICE.md`](./PRIVACY_NOTICE.md) and capture explicit informed consent (s.43(1)(a)) alongside contractual necessity (s.43(1)(b)).<br>• Quarterly vendor/region compliance check in DPO semi-annual report. | **2 × 2 = 4 (Low)** | Legal Co-founder + DPO + Dev Co-founder | Gate 1 / Pre-Phase 2 Prod |
| **R-04** | **Unauthorized Admin Access, Account Takeover & Privilege Abuse**<br>Phase 0 local bearer password accidentally deployed publicly, or a reviewer/admin account is compromised via phishing/credential stuffing, enabling mass export of applicant PII, evidence downloads, or silent score manipulation. | Bulk breach of artist PII and uploaded evidence files; loss of platform integrity and trust; mandatory 72-hour NDPC breach report. | **3 × 5 = 15 (High)** | • Retire Phase 0 static bearer token completely before any public deployment (`BLUEPRINT.md` §10.5 #46).<br>• Individual user accounts with RBAC (`artist`, `reviewer`, `admin`); deny-by-default server-side checks.<br>• Mandatory **TOTP MFA** for all admin/reviewer accounts; short session lifetimes; `httpOnly`/`Secure`/`SameSite` cookies; re-authentication for sensitive actions.<br>• Append-only `audit_logs` recording actor, before/after state, and `ip_hash` for every approval, rejection, merge, and metric edit.<br>• OWASP ASVS 5.0 L1 (public) / L2 (admin) self-check before Phase 2 exit.<br>• Staging strictly uses synthetic data — zero production PII or secrets in lower environments. | **1 × 4 = 4 (Low)** | Dev Co-founder (Builder + Ops/Incident Tech Lead) | Phase 2 (before public hosting) |
| **R-05** | **Unlawful Processing of Children's Data (<18 Years — NDPA s.31)**<br>Teenage underground artists (aged 15–17) or underage fans submit applications, phone numbers, or evidence without verifiable parental/guardian consent. | Statutory violation of NDPA s.31; heightened vulnerability of minors to online contact or exploitation. | **3 × 4 = 12 (High)** | • Explicit **18+ age-confirmation gate** on `/apply`, profile claims, and future Phase 4 fan registration.<br>• Clear Privacy Notice rule requiring verifiable written parent/guardian consent for any under-18 artist.<br>• Admin review checklist verifies age/guardian authorisation where minority is indicated.<br>• Rapid restriction & deletion procedure if underage data is discovered without valid consent. | **2 × 2 = 4 (Low)** | Legal Co-founder (Artist-Review Compliance Lead) | Phase 2 (and Gate 3 for fans) |
| **R-06** | **Delayed Breach Detection or Missed 72-Hour NDPC Notification Clock (NDPA s.40(2))**<br>Small early team fails to detect a leak, mismanages logs, or misses the 72-hour statutory NDPC reporting deadline. | Regulatory sanctions under NDPA; unmitigated harm to affected artists; reputational damage. | **3 × 4 = 12 (High)** | • Assigned **Dev Co-founder** (Ops/Incident Tech Lead) + **Legal Co-founder** (NDPC notification & breach governance) before Phase 2 production launch.<br>• One-page Personal Data Breach Runbook + pre-drafted NDPC 72-hour & data-subject notification templates (`BLUEPRINT.md` §12.4).<br>• Uptime, error-rate, and auth-anomaly alerts; internal Breach Register (NDPA s.40(7)).<br>• Never delete security/audit logs during an incident; run annual tabletop breach drill. | **2 × 2 = 4 (Low)** | Dev Co-founder (Ops/Incident Tech Lead) + Legal Co-founder / DPO | Gate 1 / Pre-Phase 2 Prod |
| **R-07** | **Free-Tier Availability/Backup Loss & Scope Creep into Phase 4/6**<br>Free-tier database pauses (e.g., Supabase 7-day idle pause), expires (Render 30-day DB expiry), or hits credit exhaustion; or fan accounts / payment features launch before required legal/DPIA gates. | Data loss or unavailability (NDPA s.39 integrity/availability); unassessed high-risk processing (fan profiling or SEC crowdfunding non-compliance). | **3 × 3 = 9 (Medium)** | • Prefer permanent free Postgres with EU pinning (Neon Free `eu-central-1`) over expiring free DBs; avoid Render Free Postgres.<br>• Automated daily encrypted backups + documented restore drill before Phase 2 exit and quarterly thereafter.<br>• Hard feature flags (`provisional_public_score: false`, fan accounts off) enforced in `feature_flags` table.<br>• Four hard Blueprint gates strictly observed: Gate 2 (Provisional Score), Gate 3 (DPIA signed before Fan Accounts), Gate 4 (Legal Opinion + separate DPIA before Payments). | **1 × 3 = 3 (Low)** | Builder Lead + Founder | Phase 2 (and ongoing) |
| **R-08** | **Third-Party API Retention / Terms Violation (Phase 3+)**<br>Caching YouTube Data API v3 Non-Authorized counts past 30 days, deriving prohibited metrics from Spotify Personal-tier API (Rule 13), or displaying unverified third-party artist photos without copyright clearance. | API revocation, copyright/IP takedowns, forced withdrawal of public scores, misleading stale profiles. | **3 × 3 = 9 (Medium)** | • Enforce [Data Rights Register v1](./RIGHTS_REGISTER.md) via `MetricAdapter.rights` (`publicDisplay`, `derivativeScore`, `storageDays`) code guards.<br>• Synthetic demo data used publicly instead of the archived 3 Dec 2026 Spotify snapshot.<br>• Automated scheduled refresh/purge honoring `storageDays` (e.g., ≤ 30 calendar days for YouTube Non-Authorized Data; ≤ 7 days on OAuth revocation).<br>• `image_rights` check per media asset; no scraping policy. | **1 × 2 = 2 (Low)** | Builder Lead + Founder / Legal Counsel | Gate 1 / Phase 2–3 |

---

## 5. Summary of Technical & Organisational Mitigations

| Control Domain | Required Implementation | Verification Evidence |
|---|---|---|
| **Data Minimisation & Synthetic Staging** | Synthetic demo roster publicly; zero real production PII in local/staging; optional phone field; zero BVN/NIN/bank data; `ip_hash` in logs. | Code/DB inspection; CI synthetic seed tests. |
| **Access Control & Auth** | Cookie sessions (`httpOnly`, `Secure`, `SameSite`), RBAC (`artist`, `reviewer`, `admin`), mandatory admin TOTP MFA, server-side object ownership checks, append-only `audit_logs`. | OWASP ASVS 5.0 L1/L2 self-assessment report. |
| **Private Evidence Security** | Cloudflare R2 EU private bucket, signed URLs (≤ 15 min), 10 MB cap, PNG/JPEG/WebP/PDF allowlist (no SVG), SHA-256 checksum, malware scan, `retention_until` auto-purge. | Storage bucket policy audit + upload validation tests. |
| **Cross-Border Governance** | EU region pinned across DB/R2/compute; written NDPA s.29(2) DPAs + SCCs/CBDTIs; explicit informed consent + Privacy Notice disclosure. | Signed DPA archive + cloud region config screenshots. |
| **Scoring Fairness & Rights** | Choice B provisional rules (≥ 2 snapshots ≥ 21 days apart, ≥ 60% coverage, Grade C excluded from leaderboards), human review, Right to be Unranked, correction/appeal workflow. | Unit tests (`signal-score.test.ts`) + dry-run backtest + 5 independently reproduced scores (Gate 2). |
| **DSR & Breach Readiness** | Export/deletion admin tooling (`GET /api/v1/artist/export`), 30-day DSR SOP, GAID Art. 40 SNAG intake at `[DPO EMAIL]`, 72-hour NDPC breach runbook & register. | Tested export/deletion workflow + breach runbook on file. |

---

## 6. Residual Risk Determination & NDPC Consultation Assessment (NDPA s.28(2) & GAID Art. 28)

- **Residual Risk Summary:** Following full implementation of the controls in Sections 4 and 5, seven of eight identified risks reduce to **Low (2–4)** and one risk (**R-01**, accidental oversharing inside artist-uploaded screenshots) reduces to **Medium (6)** — mitigated further by UI redaction guidance, private signed-URL storage, and automated retention expiry. **Zero risks remain High or Critical** once Phase 2 controls are active.
- **NDPC Prior Consultation / Filing Trigger:**
  - Under **NDPA s.28(2)**, prior consultation with the NDPC is mandatory if the DPIA indicates that processing would still result in a **high risk** in the absence of effective mitigating measures.
  - Under **GAID 2025 Art. 28(3)–(4) & (12)**, DPIAs triggered by listed mandatory activities (including **profiling/scoring** and **cross-border transfers**) must be **vetted and signed by an NDPC-certified DPO** and **filed with the NDPC where required by the Directive** prior to commencing the high-risk processing.
  - **Action Required for Counsel / Certified DPO:** Before activating **Gate 2** (Provisional Public Scores) or **Gate 3** (Phase 4 Fan Accounts), confirm whether this signed DPIA must be submitted directly to the NDPC portal under GAID Art. 28 and record the filing receipt reference below.
  - **NDPC Filing / Consultation Reference:** `[NOT YET FILED — TO BE COMPLETED BY CERTIFIED DPO / COUNSEL]`

---

## 7. Review Cadence & Re-Assessment Triggers

This DPIA is a living document reviewed **quarterly** (`BLUEPRINT.md` §12.5) and refreshed **annually**, or **immediately** before any of the following triggers occur:

1. Activation of **Choice B Provisional Public Scores** (Gate 2 — Phase 3).
2. Launch of **Phase 4 Fan Accounts, Watchlists & Gamification** (Gate 3 — expected to cross NDPA Major Importance thresholds).
3. Execution of a **Commercial Licensed Data Provider** contract (Chartmetric / Soundcharts / Viberate — Phase 5).
4. Change of **cloud hosting region** or onboarding of a new subprocessor outside the EU.
5. Any **Phase 6 Payments / Funding / KYC** proposal (requires separate Gate 4 legal opinion and standalone high-risk DPIA).
6. Any confirmed personal data breach affecting UG Market systems.

---

## 8. Sign-Off & Approval Table

> **Gate Enforcement:** Phase 2 production launch with real artist PII requires Founder/Legal Counsel, Technical Lead, and DPO initial sign-off below. Gate 2 (Provisional Scores) and Gate 3 (Phase 4 Fan Accounts) require final vetting and signature by an **NDPC-certified DPO** per GAID Art. 28(4) & Art. 28(12).

| Role | Name | Credential / Title | Decision (`Approved` / `Approved with Conditions` / `Rejected`) | Signature | Date |
|---|---|---|---|---|---|
| **Legal Co-founder (Legal, Privacy & Artist-Review Compliance Lead)** | `[LEGAL CO-FOUNDER FULL NAME]` | `[TITLE / BAR CALL NO. IF APPLICABLE]` | `[PENDING]` | `____________________` | `[YYYY-MM-DD]` |
| **Data Protection Officer (Certified DPO — GAID Art. 28)** | `[DPO FULL NAME]` | `[NDPC DPO CERTIFICATION / CREDENTIAL REF]` | `[PENDING]` | `____________________` | `[YYYY-MM-DD]` |
| **Dev Co-founder (Builder Lead & Ops / Incident Tech Lead)** | `[DEV CO-FOUNDER FULL NAME]` | `[TITLE]` | `[PENDING]` | `____________________` | `[YYYY-MM-DD]` |

### Conditions / Open Action Items Tracked to Closure

| # | Action Item | Required Before | Status |
|---|---|---|---|
| 1 | Confirm Team Ownership (Two founders: Dev Co-founder = Builder + Ops/Incident Tech Lead; Legal Co-founder = Legal/Privacy + Artist-Review Compliance Lead) | Gate 1 Exit / Phase 2 Prod | **Done (names bracketed until execution)** |
| 2 | Execute NDPA s.29(2) DPAs with EU free-tier stack (Neon/Supabase EU, Cloudflare R2 EU, Vercel EU, Resend) and verify Resend EU routing | Phase 2 Prod Launch | Open |
| 3 | Complete OWASP ASVS 5.0 L1/L2 self-check, retire Phase 0 bearer token, and run PostgreSQL backup restore drill | Phase 2 Exit | Open |
| 4 | Obtain NDPC-certified DPO vetting/signature and confirm GAID Art. 28 NDPC filing requirement | Gate 2 (Phase 3) & Gate 3 (Phase 4) | Open |
