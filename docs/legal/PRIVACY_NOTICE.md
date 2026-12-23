# UG Market — Privacy Notice (NDPA 2023 Draft)

> **DRAFT FOR LEGAL REVIEW — NOT LEGAL ADVICE**  
> This document is a Gate 1 compliance draft prepared for review, completion, and sign-off by `[LEGAL ENTITY NAME]`'s legal counsel and Data Protection Officer (DPO) under the **Nigeria Data Protection Act 2023 (NDPA)** and the **NDPC General Application and Implementation Directive 2025 (GAID 2025)**. All bracketed placeholders (`[LIKE THIS]`) must be completed and verified before public publication. Do not publish this notice in production until counsel confirms the legal entity details, DPO designation, vendor DPAs, and cross-border transfer instrument.

- **Brand / Platform:** UG Market (repository: `Marnin-A/Amplify`)
- **Document Version:** `v1.0-draft`
- **Draft Date:** 23 December 2026
- **Effective Date:** `[EFFECTIVE DATE — UPON LEGAL SIGN-OFF]`
- **Governing Law:** Nigeria Data Protection Act 2023 (NDPA) & NDPC General Application and Implementation Directive 2025 (GAID 2025)
- **Related Compliance Artifacts:** [DPIA](./DPIA.md) · [DPO Designation & Audit Checklist](./DPO_DESIGNATION.md) · [Data Rights Register v1](./RIGHTS_REGISTER.md) · [Architecture & Launch Decisions](../DECISIONS.md)

---

## 1. Who We Are (Data Controller Identity — NDPA s.27(1)(a)–(b))

**UG Market** is operated by **`[LEGAL ENTITY NAME]`** ("**UG Market**", "**we**", "**us**", or "**our**"), a company `[incorporated / registered]` in the Federal Republic of Nigeria under registration number **`[CAC NUMBER]`**, with its registered office at **`[REGISTERED OFFICE ADDRESS]`**.

For the purposes of the Nigeria Data Protection Act 2023 (NDPA), `[LEGAL ENTITY NAME]` is the **Data Controller** responsible for deciding how and why your personal data is processed on **`[PRODUCTION DOMAIN]`** and related UG Market services.

| Role | Contact Details |
|---|---|
| **Data Controller** | `[LEGAL ENTITY NAME]` (trading as **UG Market**) |
| **CAC Registration No.** | `[CAC NUMBER]` |
| **Registered Address** | `[REGISTERED OFFICE ADDRESS]` |
| **General Privacy Desk** | `[PRIVACY EMAIL]` |
| **Data Protection Officer (DPO)** | `[DPO FULL NAME / CONTRACTED DPO ENTITY]` |
| **DPO Email** | `[DPO EMAIL]` |
| **DPO Telephone** | `[DPO PHONE NUMBER]` |
| **Security Vulnerability Reports** | `[SECURITY EMAIL]` (see also `/.well-known/security.txt`) |

---

## 2. Plain-English Summary of How UG Market Handles Your Data

- **Browse without an account:** You can browse public UG Market artist profiles without creating an account or signing in.
- **No ad trackers, no data selling:** We never sell your personal data and never place third-party advertising pixels on artist pages.
- **EU cloud storage:** To meet reliability and strict security standards on our initial infrastructure, UG Market stores data in **European Union** cloud regions (Frankfurt, Germany and/or Dublin, Ireland). Section 7 explains the NDPA safeguards that protect your data during cross-border transfers.
- **Honest data labels & synthetic demo data:** At launch, any public demo figures are clearly labelled **synthetic demo data** (not live third-party streaming snapshots). Artist-submitted performance figures are marked **self-reported** and carry dates and sources.
- **No financial/KYC collection today:** UG Market does **not** currently offer payments, wallets, investments, or fan funding. We do **not** collect BVN, NIN, bank account numbers, or payment card details at this stage.

---

## 3. Categories and Sources of Personal Data We Collect

### 3.1 Categories of Personal Data

| User Group | Status at Launch | Personal Data Collected | Source of Data |
|---|---|---|---|
| **Public Site Visitors** | Active (Phase 2) | Strictly necessary technical connection data (IP address transiently processed at edge/WAF for rate limiting and DDoS protection, hashed IP for abuse logs, HTTP request metadata, basic error telemetry with PII scrubbed). | Collected automatically when you access `[PRODUCTION DOMAIN]`. |
| **Artist Applicants & Profile Claimants** | Active (Phase 2) | Stage/artist name, legal or contact email address, optional phone/WhatsApp number, city/location, music genre(s), bio, social media handles/links, streaming platform URLs and IDs (e.g., Spotify artist ID, YouTube channel ID), self-reported audience counts, account-ownership verification proof, consent version and timestamp (`ip_hash`), and communication history. | Provided directly by the artist or an authorised representative via the `/apply` form or `/api/v1/artist/claims`. |
| **Artist Evidence Uploads** | Active (Phase 2) | Screenshots, CSV/PDF exports from first-party creator dashboards (e.g., Spotify for Artists, YouTube Studio, Boomplay for Artists, Audiomack Creator Dashboard), file SHA-256 checksums, upload timestamps, and reviewer notes. | Uploaded directly by claimed/verified artists via signed upload URLs (`POST /api/v1/artist/evidence`). |
| **Dispute & Correction Submitters** | Active (Phase 3) | Artist/representative contact details, disputed metric claim, supporting evidence file(s), and resolution/appeal correspondence. | Provided directly via `POST /api/v1/artist/corrections` or `[PRIVACY EMAIL]`. |
| **Public Platform Metadata (Non-Direct Sources)** | Phased (Phase 3+, Rights-Gated) | Publicly available artist identifiers and permitted public channel/catalogue statistics (e.g., MusicBrainz MBID/release metadata, YouTube Data API v3 channel subscriber/view counts, or Instagram Business Discovery follower counts for claimed professional accounts). | Official platform APIs and, in future phases only after written licence execution, licensed analytics providers — governed strictly by our [Data Rights Register](./RIGHTS_REGISTER.md) and published at `/data-sources`. |
| **Admin & Reviewer Personnel** | Active (Phase 2) | Staff/reviewer name, email address, role (`reviewer` / `admin`), TOTP MFA enrolment status, login timestamps, and append-only administrative audit logs (`actor_user_id`, action, timestamp, `ip_hash`). | Provided during staff onboarding and generated by system audit logging. |
| **Fan Accounts & Community Profiles** | **Deferred (Future Phase 4 — Not Active at Launch)** | Email address (for passwordless magic-link login), chosen display name, optional avatar, followed artist watchlists, non-financial XP/badges, privacy preferences, and opt-in weekly digest preferences. | Provided directly by the fan only after Phase 4 launches following Gate 3 DPIA sign-off. |

### 3.2 Data We Expressly Do Not Collect at Launch

- **No Sensitive Personal Data (NDPA s.30):** We do not request biometric data, health records, religious or political beliefs, ethnic origin, or trade-union membership.
- **No Financial or Government Identity Data:** We do not collect Bank Verification Numbers (BVN), National Identification Numbers (NIN), payment card numbers, bank account numbers, or tax IDs during Phases 1–4. Please **redact** any personal bank details, home addresses, or unrelated third-party personal information before uploading dashboard screenshots or exports as evidence.

---

## 4. Purposes and Lawful Bases for Processing (NDPA ss.25–26 & GAID Art. 16)

Under NDPA s.25, we only process personal data where a specific statutory lawful basis applies:

| Purpose of Processing | Categories of Data | Lawful Basis (NDPA s.25) | Additional Safeguards & Notes |
|---|---|---|---|
| **Reviewing artist intake applications & verifying profile ownership** | Artist application fields, email, optional phone/WhatsApp, platform URLs, ownership proofs | **Contractual necessity / pre-contractual steps** (s.25(1)(b)(i)) & **Consent** (s.25(1)(a)) | Required to evaluate your request to be listed or claim an artist profile. |
| **Publishing approved artist profiles & self-reported / verified metrics** | Stage name, city, genre, bio, verified platform links, dated metric snapshots, source receipts | **Consent** (s.25(1)(a)) & **Contractual necessity** (s.25(1)(b)(i)) | Contact email and phone/WhatsApp are **never** published publicly without separate explicit consent. |
| **Verifying artist-submitted evidence files (Grade C/A) & generating Provisional UG Signal Scores** | Uploaded exports/screenshots, metric snapshots, reviewer notes, cohort percentile breakdowns | **Explicit Consent** (s.25(1)(a), s.26 & GAID Art. 18) | Artists may withdraw consent or exercise the **Right to be Unranked** at any time (see Section 10). |
| **Sending transactional service messages** (application receipts, approval/rejection notices, correction outcomes, magic-link sign-ins) | Contact email address, artist/user name, ticket reference | **Contractual necessity** (s.25(1)(b)(i)) | Strictly non-promotional operational emails. |
| **Platform security, anti-spam, rate limiting, fraud/anomaly detection & audit trails** | Hashed IP addresses (`ip_hash`), request metadata, honeypot triggers, `audit_logs`, anomaly flags | **Legitimate interest** (s.25(1)(b)(v)) — protecting platform integrity, preventing fake/bot inflation, and securing accounts | Subject to a balancing assessment confirming no override of fundamental rights (NDPA s.25(2)); zero raw PII in server logs. |
| **Handling data-subject rights (DSRs), grievances (SNAG), legal claims & NDPC compliance** | Requestor contact details, verification proof, consent logs, audit records, breach register | **Legal obligation** (s.25(1)(b)(ii)) | Necessary to comply with NDPA 2023, GAID 2025, and court/regulatory orders. |
| **Future Phase 4 fan accounts, watchlists & non-financial badges** *(not active at launch)* | Fan email, display name, watchlists, XP/badges, privacy settings | **Contractual necessity** (s.25(1)(b)(i)) | Activated only after Gate 3 DPIA sign-off and live notice update. |
| **Future optional weekly digest / product announcements** *(not active at launch)* | Email address, city/genre preferences | **Consent** (s.25(1)(a) & GAID Art. 18(1)(a)) | Strictly opt-in (never pre-ticked); one-click unsubscribe in every email. |

---

## 5. Cookies and Similar Tracking Technologies (GAID 2025 Art. 19)

- **Strictly necessary cookies only at launch:** UG Market uses only strictly necessary, first-party cookies (for example, `httpOnly`, `Secure`, `SameSite` authentication/session cookies for signed-in artists and admins, and Cloudflare edge security/anti-bot tokens). Under GAID Art. 19(5)–(6), necessary cookies that enable core functionality, security, and network stability do not require opt-in consent, but are transparently disclosed here.
- **No advertising or cross-site tracking cookies:** We do not run Meta pixels, Google Ads trackers, or third-party behavioural profiling scripts.
- **Future optional cookies:** If UG Market ever introduces non-essential analytics or preference cookies, we will present a conspicuous, upfront **Accept / Reject** cookie choice banner on first load in compliance with GAID Art. 19(4)–(6) (never buried solely in a page footer) and provide an easy mechanism to withdraw consent at any time.

---

## 6. Subprocessors and Categories of Recipients (NDPA s.27(1)(c) & s.29)

We share personal data only with vetted service providers ("Data Processors") strictly necessary to operate UG Market, governed by written Data Processing Agreements (DPAs) under **NDPA s.29(2)**.

### 6.1 Launch Infrastructure Subprocessors (EU-Pinned Stack)

| Category | Current / Target Provider | Hosting / Processing Region | Purpose | DPA / Contract Status |
|---|---|---|---|---|
| **Managed PostgreSQL Database** | Neon (`eu-central-1`, Frankfurt) **or** Supabase (EU Frankfurt / Ireland) `[CONFIRM FINAL SELECTION]` | European Union (Frankfurt, Germany / Dublin, Ireland) | Primary database storing artist profiles, applications, metric snapshots, consents, and audit logs. | `[PENDING DPA EXECUTION]` |
| **Private Object Storage** | Cloudflare R2 (EU Jurisdiction Pinning) | European Union | Encrypted private storage for artist evidence uploads (`evidence_files`), accessed only via short-lived signed URLs. | `[PENDING DPA EXECUTION]` |
| **Web / API Hosting & Edge WAF/CDN** | Vercel (EU Serverless Region — Frankfurt `fra1` / Dublin `dub1`) and/or Cloudflare (DNS / WAF / CDN) `[CONFIRM FINAL SELECTION]` | European Union (compute pinned to EU; global edge routing for static public pages) | Serving SSR public pages, API route handlers, TLS termination, and DDoS/WAF protection. | `[PENDING DPA EXECUTION]` |
| **Transactional Email** | Resend (EU Region — Ireland `eu-west-1` where supported) | European Union `[VERIFY EU REGION PINNING ON PLAN]` | Delivering application receipts, review outcomes, correction notifications, and magic-link sign-in emails. | `[PENDING DPA EXECUTION]` |
| **Error Tracking & Uptime Monitoring** *(optional)* | Sentry (EU data residency — `de.sentry.io`) `[CONFIRM IF ENABLED]` | European Union (Germany) | Application error tracking with automated PII scrubbing enabled before transmission. | `[PENDING DPA EXECUTION]` |
| **Professional Advisers & Regulators** | Legal counsel, NDPC-licensed DPCO (`[DPCO NAME]`), Nigeria Data Protection Commission (NDPC) | Federal Republic of Nigeria | Statutory audits, DPIA vetting, legal advice, breach notification, and regulatory inquiries. | Statutory / Engagement Letter |

> **Infrastructure note:** UG Market does **not** use hosting tiers that prevent EU region pinning (for example, Railway's Free plan does not allow EU region selection and is therefore excluded from production personal-data hosting). Any future change in subprocessors or hosting region will trigger an update to this Privacy Notice and our [DPIA](./DPIA.md).

---

## 7. Cross-Border Data Transfers: Nigeria to the European Union (NDPA ss.41–43 & GAID Art. 45)

Because UG Market's cloud database, encrypted file storage, compute, and transactional email providers operate in the **European Union** (primarily Frankfurt, Germany and/or Dublin, Ireland), personal data collected from individuals in Nigeria is transferred outside Nigeria.

We protect all cross-border transfers under **Part VIII of the NDPA (ss.41–43)** and **GAID 2025 Art. 45** using layered safeguards:

1. **Adequate Protection & Contractual Safeguards (NDPA ss.41(1)(a) & 42; GAID Art. 45):** Data is pinned to **European Union** jurisdictions governed by the EU General Data Protection Regulation (GDPR), which enforces strong statutory data protection, independent supervision, and enforceable data-subject rights. We additionally execute written Data Processing Agreements (NDPA s.29(2)) incorporating Standard Contractual Clauses / NDPC-recognised Cross-Border Data Transfer Instruments (CBDTIs) with every subprocessor.
2. **Supplementary Statutory Bases Pending Legal/NDPC Confirmation (NDPA s.43 & GAID Art. 18(1)(e)):** `[COUNSEL REVIEW NOTE: Confirm current NDPC adequacy list status for Germany/Ireland under NDPA s.42 and whether an NDPC-approved transfer instrument filing is required.]` Where an NDPC adequacy decision or approved transfer instrument is not yet formally established for a specific subprocessor flow, we rely on:
   - **Your explicit, informed consent** (NDPA s.43(1)(a)) obtained at submission/sign-up after clearly informing you that your data will be stored in EU-hosted cloud infrastructure and explaining the safeguards and potential risks; and/or
   - **Contractual necessity** (NDPA s.43(1)(b)), where transfer to our EU cloud infrastructure is strictly necessary to review your application, host your claimed profile, or provide the service you requested.
3. **Technical Transfer Protections:** All data in transit between Nigeria and EU servers is encrypted using TLS 1.2+/1.3 (HTTPS), and all stored databases and evidence buckets are encrypted at rest (AES-256).

You may request a plain-English summary of our current cross-border transfer safeguards at any time by emailing **`[DPO EMAIL]`**.

---

## 8. Data Retention Schedule (NDPA s.24(1)(d) & s.27(1)(e))

We keep personal data only for as long as necessary for the purpose it was collected, or as required by Nigerian law. Every uploaded evidence file is assigned an explicit `retention_until` date at upload.

| Data Category | Retention Period | Action at Expiry |
|---|---|---|
| **Pending artist applications** | Until reviewed, or maximum **`[90 days]`** of inactivity | Reviewed or auto-closed and moved to rejected-application deletion schedule. |
| **Rejected artist applications (PII: email, phone, bio, notes)** | **`[90 days]`** from final rejection decision (allowing time for any appeal or enquiry) | Personal identifiers permanently deleted; only non-identifying aggregate application counts retained. |
| **Approved artist profiles & public metric snapshots** | Duration of active listing on UG Market | On artist deletion or opt-out request, personal contact fields deleted within **`[30 days]`**; public listing unpublished or anonymised per request. |
| **Artist evidence files (`evidence_files` in private R2 EU bucket)** | Default **`[12 months]`** from verification date (or **`[30 days]`** after rejection / withdrawal of consent / account deletion, whichever is earlier) | Automated scheduled deletion of raw file from R2 EU; file SHA-256 checksum and non-PII verification audit record retained. |
| **Consent records (`consents`) & correction/dispute tickets (`corrections`)** | **`[3 years]`** after withdrawal/resolution `[COUNSEL TO CONFIRM: 3 OR 6 YEARS UNDER LIMITATION LAW]` | Permanently deleted or fully anonymised once legal defence window expires. |
| **Admin & verification `audit_logs`** | **`[24 months]`** | Stored append-only with PII redacted/hashed (`ip_hash`); purged or archived without personal identifiers at expiry. |
| **Application & edge security logs** | **`[30 days]`** | Automated rolling expiry; zero raw email/phone/evidence content logged. |
| **Third-party API cached data** | Strictly per provider terms (e.g., YouTube Data API v3 Non-Authorized data refreshed or deleted within **30 calendar days**; YouTube Authorized data deleted within **7 calendar days** of revocation) | Automated scheduled refresh or purge job per adapter `storageDays` setting. |
| **Future Phase 4 fan accounts** *(not active at launch)* | Duration of active account (or inactive account notice after **`[24 months]`**) | Deleted within **`[30 days]`** of user deletion request. |

---

## 9. How We Protect Your Data (Security Summary — NDPA s.39)

We design UG Market against the **OWASP ASVS 5.0** baseline (Level 1 for public surfaces; Level 2 target for admin and artist-evidence surfaces), implementing technical and organisational controls proportional to our launch phase:

- **Encryption:** HTTPS/TLS encryption in transit for all web, API, and database connections; encryption at rest for PostgreSQL databases, backups, and R2 object storage.
- **Private Evidence Storage:** Uploaded artist evidence files are stored in a **private** EU Cloudflare R2 bucket (never publicly enumerable), accessed exclusively through short-lived cryptographically signed URLs, with a 10 MB file cap, strict image/PDF MIME allowlist (no executable files or SVGs), SHA-256 checksums, and malware scanning before reviewer preview.
- **Access Control & Authentication:** Role-based access control (`artist`, `reviewer`, `admin`), secure `httpOnly` / `Secure` / `SameSite` session cookies, server-side object ownership checks (preventing unauthorised cross-account access), and mandatory **TOTP Multi-Factor Authentication (MFA)** for all reviewer and admin accounts.
- **Auditability & Separation of Environments:** Append-only `audit_logs` record every admin approval, rejection, verification, merge, and metric correction. Staging and local environments strictly use **synthetic data only** — real production personal data is never copied into test environments.
- **Backups & Testing:** Automated encrypted database backups with tested restore drills prior to production launch and quarterly thereafter.

---

## 10. Provisional Scoring Transparency & Automated Processing (NDPA ss.27 & 37)

UG Market operates an audience-signal measurement model (**UG Signal Score**). Under **NDPA s.37**, you have the right not to be subject to a decision based solely on automated processing (including profiling) that produces legal or similarly significant effects concerning you.

To ensure fairness, transparency, and human accountability:

1. **Launch Choice B — Provisional Only & Hidden by Default:** No public UG Signal Score is displayed until an artist has **at least two comparable, human-reviewed metric snapshots taken at least 21 days apart** and **at least 60% pillar weight coverage**. Below that threshold, the profile displays `insufficient_data` rather than guessing or substituting zero.
2. **Self-Reported Label & Leaderboard Exclusion:** Any provisional score computed from artist-submitted Grade C evidence is prominently labelled **`Provisional (self-reported)`**, shows exact coverage %, source receipts, and snapshot dates, and is **excluded from headline leaderboards**. Full verified scores activate only after licensed Grade A/B data rights are secured.
3. **Not a Valuation or Verdict:** A UG Signal Score measures observed audience attention and momentum within a declared Nigerian cohort. It is **never** a naira valuation, an assessment of artistic worth, a credit score, or an investment recommendation.
4. **Human-in-the-Loop Review & Corrections:** Evidence verification, fraud/anomaly exclusions, and dispute resolutions involve human reviewer sign-off — not solely automated profiling. Artists can view the full methodology at `/methodology`, inspect every raw input behind their score, and file a correction ticket (`POST /api/v1/artist/corrections`) with an appeal route.
5. **Right to Be Unranked:** Any artist may opt out of public scoring and rankings at any time while keeping a basic profile (or requesting complete profile removal), without penalty.

---

## 11. Your Rights Under the NDPA 2023 (Part VI, ss.34–38)

Subject to applicable statutory exemptions, you have the following rights regarding your personal data:

1. **Right to Confirmation & Access (NDPA s.34(1)(a)–(b)):** Ask whether we process your personal data and obtain a copy along with information on purposes, categories, recipients, retention, and cross-border safeguards.
2. **Right to Rectification (NDPA s.34(1)(c)):** Ask us to correct inaccurate, outdated, incomplete, or misleading personal data (at no cost where we are responsible for the error).
3. **Right to Erasure / Deletion (NDPA s.34(1)(d) & s.34(2)):** Ask us to delete your personal data without undue delay where it is no longer necessary, where you withdraw consent and no other lawful basis applies, or where processing is unlawful.
4. **Right to Restriction of Processing (NDPA s.34(1)(a)(v)):** Ask us to temporarily pause processing while accuracy is contested or an objection/dispute is reviewed.
5. **Right to Withdraw Consent (NDPA s.35):** Where processing relies on consent (such as evidence uploads, provisional scoring, or future digest emails), withdraw your consent at any time. Withdrawal does not affect the lawfulness of processing carried out before withdrawal.
6. **Right to Object (NDPA s.36):** Object to processing based on our legitimate interests, and object at any time to processing for direct marketing (we do not conduct unsolicited direct marketing).
7. **Rights Regarding Automated Decision-Making & Profiling (NDPA s.37):** Request human intervention, express your views, contest any provisional score or anomaly flag, or opt out of public ranking.
8. **Right to Data Portability (NDPA s.38):** Receive the personal data you provided to us in a structured, commonly used, machine-readable format (JSON/CSV — artists can also use `GET /api/v1/artist/export` once live).

### How to Exercise Your Rights & Response Timelines

- **How to submit:** Email **`[DPO EMAIL]`** or **`[PRIVACY EMAIL]`** with the subject line `"NDPA Data Subject Request"`, or use the in-portal export/deletion tools once available.
- **Identity verification:** To prevent unauthorised disclosure, we may ask for reasonable verification matching your account or application email (we will not demand unnecessary government IDs where email/account verification suffices).
- **Cost:** Requests are handled **free of charge**, except where a request is manifestly unfounded, repetitive, or excessive (in which case we will explain our reasons in writing).
- **Timeline:** We acknowledge requests within **`[5 working days]`** and provide a substantive response **within 30 calendar days** of receiving a valid, verified request. For unusually complex or high-volume requests, we may extend this period by up to an additional **60 calendar days**, provided we notify you in writing within the initial 30-day window and explain the reasons for the delay.

---

## 12. Personal Data Breach Notification Commitment (NDPA s.40)

UG Market maintains an internal Personal Data Breach Register (NDPA s.40(7)) and incident response runbook:

- **72-Hour Regulatory Notification (NDPA s.40(2)):** If we become aware of a personal data breach that is likely to result in a risk to the rights and freedoms of individuals, we will notify the **Nigeria Data Protection Commission (NDPC)** within **72 hours** of becoming aware of the breach (or, where not feasible within 72 hours, provide reasons for the delay and supply information in phases without undue delay).
- **Notification to Affected Individuals (NDPA s.40(3)):** Where a breach is likely to result in a **high risk** to your rights and freedoms, we will communicate the breach directly to affected individuals without undue delay (immediately where urgent protective steps are needed) in plain English, setting out what happened, likely consequences, containment steps taken, and how to contact our DPO.

---

## 13. Children and Age Gate (NDPA s.31)

Under **NDPA s.31** and **s.65** (read with the Nigerian Child's Rights Act), a **child** is any person **under 18 years of age**.

- **18+ Age Requirement:** UG Market's artist intake form, profile claim workflow, evidence upload portal, and future Phase 4 fan accounts are intended strictly for individuals **aged 18 years and older**.
- **Under-18 Artists:** If an emerging artist is under 18, an application or evidence submission may **only** be made with the **verifiable written consent of a parent or legal guardian** in compliance with NDPA s.31(1)–(2). We apply age-confirmation gates at submission and verify parental/guardian authorisation before publishing any minor's profile.
- **Inadvertent Collection:** If you believe a person under 18 has submitted personal data to UG Market without verifiable parental or guardian consent, please notify **`[DPO EMAIL]`** immediately so we can restrict and delete the data promptly.

---

## 14. Grievances (SNAG), NDPC Complaints & Judicial Remedies

If you have any concern about how UG Market processes your personal data, you have multiple avenues of redress:

1. **Contact Our DPO First:** Email **`[DPO EMAIL]`** so we can investigate and resolve your concern quickly.
2. **Standard Notice to Address Grievance (SNAG — GAID 2025 Art. 40):** You may submit a formal **Standard Notice to Address Grievance (SNAG)** directly to our DPO at `[DPO EMAIL]` or `[REGISTERED OFFICE ADDRESS]` requesting internal remediation of an alleged NDPA/GAID infringement.
3. **Lodge a Complaint with the NDPC (NDPA s.46):** You have the right at any time — without having to exhaust internal remedies first — to lodge a complaint with Nigeria's supervisory authority:
   - **Regulator:** Nigeria Data Protection Commission (NDPC)
   - **Website:** `https://ndpc.gov.ng`
   - **Email:** `info@ndpc.gov.ng` *(verify current NDPC complaints email/portal link before publication)*
   - **Head Office:** No. 12 Clement Isong Street, Asokoro, Abuja, Federal Capital Territory, Nigeria *(verify current NDPC address before publication)*
4. **Judicial Redress (NDPA s.51):** You also retain the right under NDPA s.51 and Section 37 of the 1999 Constitution of the Federal Republic of Nigeria (as amended) to seek civil remedies before a court of competent jurisdiction.

---

## 15. Changes to This Privacy Notice

We version every publication of this Privacy Notice (`v1.0`, `v1.1`, etc.) and record the specific version agreed to in our `consents` log. If we make material changes — such as launching Phase 4 fan accounts, onboarding a licensed commercial data provider, or changing hosting regions — we will update the effective date, post a prominent notice on `[PRODUCTION DOMAIN]`, and notify registered artists/users by email before the changes take effect.

---

## 16. Pre-Publication Legal Review Checklist (Internal — Remove Before Publishing)

- [ ] Replace all `[BRACKETED PLACEHOLDERS]` (`[LEGAL ENTITY NAME]`, `[CAC NUMBER]`, `[REGISTERED OFFICE ADDRESS]`, `[PRODUCTION DOMAIN]`, `[PRIVACY EMAIL]`, `[DPO FULL NAME]`, `[DPO EMAIL]`, `[DPO PHONE NUMBER]`, `[SECURITY EMAIL]`, `[EFFECTIVE DATE]`).
- [ ] Confirm final EU subprocessor stack (Neon vs. Supabase; Vercel EU vs. Cloudflare; Resend EU pinning; Sentry EU on/off) and execute written DPAs under NDPA s.29(2).
- [ ] Confirm NDPA s.42 adequacy / GAID Art. 45 CBDTI status for Germany/Ireland transfers and finalise Section 7 wording.
- [ ] Confirm statutory retention windows in Section 8 (especially 3-year vs. 6-year dispute/consent retention under applicable Nigerian limitation laws).
- [ ] Verify current NDPC complaints email, portal URL, and Abuja head-office address in Section 14.
- [ ] Review and approve plain-English wording with Founder / Nigerian legal counsel and designated DPO.
