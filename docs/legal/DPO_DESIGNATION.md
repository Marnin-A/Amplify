# UG Market — DPO Designation Template & NDPC Registration / DPCO Audit Checklist

> **DRAFT FOR LEGAL REVIEW — NOT LEGAL ADVICE**  
> Prepared under **Sections 32, 33, and 44 of the Nigeria Data Protection Act 2023 (NDPA)** and **Articles 7–14 & Schedule 7 of the NDPC General Application and Implementation Directive 2025 (GAID 2025)** (which replaced NDPR 2019 per GAID Art. 3(3)). All bracketed placeholders (`[LIKE THIS]`) must be verified and executed by `[LEGAL ENTITY NAME]`'s leadership and legal counsel. Do not invent or assume NDPC registrations, certification numbers, or fee figures — confirm live NDPC portal requirements and Schedule 10 fee schedules before filing.

- **Brand / Platform:** UG Market (repo: `Marnin-A/Amplify`)
- **Document Version:** `v1.0-draft`
- **Draft Date:** 23 December 2026
- **Related Compliance Artifacts:** [Privacy Notice](./PRIVACY_NOTICE.md) · [DPIA](./DPIA.md) · [Data Rights Register v1](./RIGHTS_REGISTER.md) · [Architecture & Launch Decisions](../DECISIONS.md)

---

## Part 1: Statutory Distinction — Internal/External DPO (NDPA s.32) vs. NDPC-Licensed DPCO (NDPA s.33)

A frequent compliance mistake in Nigeria is confusing an organisation's **Data Protection Officer (DPO)** with an NDPC-licensed **Data Protection Compliance Organisation (DPCO)**. They are legally distinct roles under the NDPA 2023:

| Dimension | Data Protection Officer (DPO) — **NDPA s.32 & GAID Arts. 11–14** | Data Protection Compliance Organisation (DPCO) — **NDPA s.33 & GAID Art. 10(14)** |
|---|---|---|
| **What it is** | An **individual** (internal employee or external individual/firm engaged via service contract) designated by UG Market to advise on and monitor internal NDPA compliance. | An **independent corporate entity/firm formally licensed by the NDPC** under NDPA s.33 to perform statutory data protection audits, training, compliance advisory, and regulatory CAR filings. |
| **Requires NDPC Corporate Licensing?** | **No corporate DPCO licence required** to designate an internal or contracted DPO under s.32(1). *However*, under **GAID Art. 28(4) & (12)**, mandatory **DPIAs must be vetted and signed by a DPO certified by the NDPC** (verify current NDPC DPO credential / Annual Credential Assessment status with counsel). | **Yes — mandatory NDPC licence under NDPA s.33.** Only an entity holding an active licence listed on the NDPC's published DPCO directory may conduct statutory compliance audits and file Compliance Audit Returns (CARs) on behalf of UHL/EHL controllers (unless otherwise approved by the Commission). |
| **Can UG Market perform this role internally?** | **Yes** — UG Market may designate an internal officer (including a legally qualified employee or officer, subject to conflict-of-interest guardrails under GAID Art. 11(8)) or outsource DPO-as-a-Service by contract. | **No** — UG Market **cannot** self-licence as its own DPCO or self-file UHL/EHL Compliance Audit Returns without engaging an independent NDPC-licensed DPCO. |
| **Core Statutory Outputs** | • Internal compliance advice & monitoring (s.32(3))<br>• Contact point for data subjects (DSRs & GAID Art. 40 SNAGs) and NDPC<br>• **Semi-annual data protection report** to management forming part of RoPA (GAID Art. 7(e) & Art. 12–13)<br>• DPIA oversight / vetting (when NDPC-certified)<br>• 72-hour breach triage & reporting coordination (s.40) | • Independent annual NDPA compliance audit & verification of the DPO's semi-annual reports<br>• Filing annual **Compliance Audit Returns (CARs)** on the GAID Schedule 2 template for UHL/EHL controllers (GAID Art. 10(14))<br>• Advisory support on NDPC registration, cross-border transfer instruments, and regulatory inquiries |
| **When UG Market Needs It** | **Gate 1 / Pre-Phase 2 Launch** (designate and publish contact details in [`PRIVACY_NOTICE.md`](./PRIVACY_NOTICE.md); ensure NDPC-certified DPO vetting before Gate 2 / Gate 3 DPIA sign-off). | **When crossing DCPMI audit thresholds** (confirmed EHL/UHL — expected at Phase 4 fan accounts or earlier if Schedule 7 factors apply) and optionally in Phase 1–2 for independent DPIA/registration review. |

> **Conflict-of-Interest Note for Founder-Lawyers (GAID Art. 11(8)):** Under GAID Art. 11(8), a DPO may fulfil other duties *only* if those duties do not create a conflict of interest (for instance, a person who solely decides product/commercial processing purposes cannot independently audit their own decisions once operations scale). At initial pre-revenue Phase 1–2 scale, counsel should document whether an interim internal appointment is acceptable pending transition to an independent/contracted NDPC-certified DPO prior to Phase 3–4 scaling.

---

## Part 2: DPO Designation & Appointment Template (NDPA s.32 & GAID Arts. 11–14)

```text
================================================================================
                DATA PROTECTION OFFICER (DPO) DESIGNATION LETTER
         (Pursuant to Section 32, Nigeria Data Protection Act 2023 and
         Articles 11–14, NDPC General Application & Implementation
                              Directive 2025)
================================================================================

Date:                  [YYYY-MM-DD]
Reference No.:         [UGM-DPO-2026-001]

To:                    [APPOINTEE FULL NAME]
Role / Firm:           [INTERNAL TITLE OR EXTERNAL SERVICE PROVIDER FIRM NAME]
Email / Telephone:     [DPO EMAIL] | [DPO PHONE NUMBER]
NDPC Credential Ref.:  [NDPC CERTIFIED DPO CREDENTIAL / ACA REF — OR "IN PROGRESS"]

From:                  [LEGAL ENTITY NAME] (trading as "UG Market")
CAC Registration No.:  [CAC NUMBER]
Registered Address:    [REGISTERED OFFICE ADDRESS]

1. DESIGNATION AND EFFECTIVE DATE
   Pursuant to Section 32 of the Nigeria Data Protection Act 2023 ("NDPA") and
   Article 11 of the NDPC General Application and Implementation Directive 2025
   ("GAID 2025"), [LEGAL ENTITY NAME] ("the Controller") hereby designates
   [APPOINTEE FULL NAME] as its Data Protection Officer ("DPO"), serving as
   [an internal officer / an external DPO under a written Service Contract dated
   [CONTRACT DATE]], with effect from [EFFECTIVE DATE].

2. QUALIFICATIONS (NDPA s.32(1))
   The Controller confirms that the Appointee possesses expert knowledge of
   Nigerian data protection law and practices (including NDPA 2023 and GAID
   2025) and the practical capability to discharge the statutory duties set out
   below.

3. STATUTORY DUTIES AND AUTHORITY (NDPA s.32(3) & GAID Arts. 11–14)
   The DPO shall have full authority and responsibility to:
   (a) Advise the Controller, its employees, contractors, and processors on
       their obligations under the NDPA 2023, GAID 2025, and applicable data
       protection laws;
   (b) Monitor ongoing compliance with the NDPA, GAID 2025, internal privacy
       policies, vendor Data Processing Agreements (NDPA s.29(2)), cross-border
       transfer safeguards (NDPA ss.41–43), and data retention schedules;
   (c) Serve as the primary point of contact for the Nigeria Data Protection
       Commission (NDPC) and for data subjects exercising rights under NDPA
       Part VI (ss.34–38) or issuing a Standard Notice to Address Grievance
       (SNAG) under GAID Art. 40;
   (d) Oversee and (where NDPC-certified under GAID Art. 28) vet and sign Data
       Privacy Impact Assessments (DPIAs) prior to high-risk processing;
   (e) Compile and submit a mandatory Semi-Annual Data Protection Report to
       management (GAID Art. 7(e) & Art. 12–13) covering privacy notice
       compliance, categories of data processed, security controls, DSR/SNAG
       logs, and cross-border transfers, to be acknowledged by management,
       maintained in the Record of Processing Activities (RoPA), and verified
       by an NDPC-licensed DPCO during compliance audits;
   (f) Coordinate personal data breach triage, maintenance of the Personal Data
       Breach Register (NDPA s.40(7)), 72-hour notifications to the NDPC
       (NDPA s.40(2)), and notifications to affected data subjects (s.40(3));
   (g) Oversee staff/reviewer data protection sensitisation and annual training.

4. INDEPENDENCE, REPORTING LINE & PROTECTIONS (NDPA s.32 & GAID Art. 11)
   (a) Direct Reporting: The DPO shall report directly to the highest
       management level of the Controller ([FOUNDER / MANAGING DIRECTOR / BOARD
       OF DIRECTORS]).
   (b) Non-Interference & Protection: The DPO shall not receive instructions
       regarding the exercise of statutory compliance judgment and shall not be
       dismissed, demoted, or penalised for performing DPO tasks in good faith.
   (c) Conflict of Interest: Where the DPO performs additional functions within
       the Controller, the Controller shall document and enforce safeguards so
       that such functions do not create a conflict of interest with the DPO's
       independent monitoring mandate.
   (d) Resources & Access: The Controller shall provide timely access to
       personal data processing inventories, system architectures, vendor DPAs,
       staging/production controls, and training/certification budgets required
       to perform these duties.
   (e) Confidentiality: The DPO is bound by strict confidentiality regarding
       all personal data and compliance matters encountered in the course of
       duty, subject to lawful regulatory disclosures to the NDPC.

5. PUBLICATION AND NDPC NOTIFICATION (GAID Art. 11(2))
   The Controller shall publish the DPO's contact details ([DPO EMAIL] and
   [DPO PHONE NUMBER]) prominently in UG Market's public Privacy Notice and
   communicate the designation to the NDPC in the prescribed form upon
   registration (and notify the NDPC within 60 days of any change).

SIGNED FOR AND ON BEHALF OF [LEGAL ENTITY NAME]:

Name:       [AUTHORISED SIGNATORY FULL NAME]
Title:      [FOUNDER / DIRECTOR]
Signature:  ______________________________    Date: [YYYY-MM-DD]

ACCEPTANCE BY DESIGNATED DPO:

I accept designation as Data Protection Officer for [LEGAL ENTITY NAME] on the
statutory terms above and confirm I have disclosed any potential conflicts of
interest to management.

Name:       [APPOINTEE FULL NAME]
Signature:  ______________________________    Date: [YYYY-MM-DD]
================================================================================
```

---

## Part 3: Data Controller of Major Importance (DCPMI) Classification & GAID Art. 9 Registration Matrix

Under **NDPA s.44**, **s.65**, and **GAID 2025 Arts. 8–10 & Schedule 7**, organisations operating in Nigeria (including platforms targeting data subjects in Nigeria) must assess whether they qualify as a **Data Controller or Data Processor of Major Importance (DCPMI / DPMI)** across three regulatory tiers:

| Classification Tier | Statutory / GAID Schedule 7 Triggers (Illustrative Volume & Factor Criteria) | NDPC Registration Requirement (NDPA s.44 & GAID Art. 9) | Annual Compliance Audit Return (CAR) via Licensed DPCO (NDPA s.33 & GAID Art. 10) |
|---|---|---|---|
| **Below DCPMI Threshold** | Processes personal data of **≤ 200 data subjects within 6 months** AND does not trigger Schedule 7 sector classifications or "any four" factor tests (e.g., high cloud dependence, cross-border transfer volume, sensitive commercial processing). *Confirm factor test with counsel — do not rely on headcount alone.* | Not required to register as DCPMI yet; monitor 6-month unique data subject volume monthly. **Core NDPA duties (ss.24–31, 34–43) still apply in full.** | Not required to file statutory CAR while below threshold; maintain internal RoPA and voluntary DPO oversight. |
| **OHL — Ordinary-High Level** | Processes personal data of **> 200 to 1,000 data subjects within 6 months**, or processes sensitive personal data of > 200 data subjects commercially, or meets OHL Schedule 7 factor criteria. | **Register with NDPC** within 6 months of qualifying and **renew registration annually** (GAID Art. 9). Notify material changes within **60 days**. | **Counsel/DPCO confirmation required:** Under GAID Art. 9, OHL renews registration annually rather than filing annual CARs; however, legal commentary notes textual tension with broader wording in GAID Art. 10(6). Confirm live NDPC portal rule with counsel/DPCO before filing deadline. |
| **EHL — Extra-High Level** | Processes personal data of **> 1,000 to 5,000 data subjects within 6 months**, or falls within designated EHL sectors/factors under Schedule 7. | **One-time registration with NDPC** within 6 months of qualifying (GAID Art. 9). Notify material changes within **60 days**. | **Mandatory annual CAR** filed on GAID Schedule 2 template through an **NDPC-licensed DPCO** (NDPA s.33 & GAID Art. 10(14)). |
| **UHL — Ultra-High Level** | Processes personal data of **> 5,000 data subjects within 6 months**, or falls within designated UHL sectors (e.g., public social media/messaging app proprietors, payment gateways, fintechs, banks, telecoms). | **One-time registration with NDPC** within 6 months of qualifying (GAID Art. 9). Notify material changes within **60 days**. | **Mandatory annual CAR** filed on GAID Schedule 2 template through an **NDPC-licensed DPCO** (NDPA s.33 & GAID Art. 10(14)). |

### UG Market Phase-by-Phase DCPMI Trigger Tracker

| UG Market Phase | Projected 6-Month Unique Data Subjects | Expected Tier | Compliance Trigger Action |
|---|---|---|---|
| **Phase 1–2 (Foundation & Artist Intake)** | ~20 – 150 artists/applicants + 1–5 staff (synthetic public demo; zero fan accounts) | **Below Threshold or OHL** *(confirm Schedule 7 cross-border/cloud factor test with counsel)* | Execute DPO designation (Part 2), publish Privacy Notice, sign EU vendor DPAs, track monthly unique data subjects. |
| **Phase 3 (Provisional Scores — Gate 2)** | ~50 – 400 artists/applicants | **OHL** (once > 200 unique data subjects in 6 months) | Register with NDPC within 6 months of crossing threshold; obtain NDPC-certified DPO vetting/sign-off on [`DPIA.md`](./DPIA.md). |
| **Phase 4 (Fan Accounts & Gamification — Gate 3)** | 1,000 – 10,000+ fan & artist accounts | **EHL → UHL** (also assess UHL "public social media app" classification with counsel) | Complete/upgrade NDPC DCPMI registration; engage **NDPC-licensed DPCO** (NDPA s.33); initiate annual CAR cycle; confirm signed DPIA before launch. |
| **Phase 6 (Funding / Payments — Gate 4)** | Potentially fintech/crowdfunding regulated | **UHL** (+ SEC Nigeria Crowdfunding Intermediary rules) | Separate Gate 4 legal opinion, SEC compliance, external pentest, standalone high-risk DPIA, full UHL DPCO audit. |

---

## Part 4: Gate 1 & Annual Compliance Audit Return (CAR) Operational Checklist

### 4.1 Pre-Launch & Registration Checklist (Gate 1 / Phase 2)

- [ ] **Formal DCPMI Self-Classification Memo:** Legal counsel reviews GAID 2025 Schedule 7 volume rules and factor tests against UG Market's Phase 2 profile and documents whether UG Market is currently Non-DCPMI, OHL, EHL, or UHL.
- [ ] **Execute DPO Designation (Part 2):** Appoint `[DPO FULL NAME]` under NDPA s.32, confirm conflict-of-interest guardrails, and verify NDPC certification status for DPIA sign-off (GAID Art. 28).
- [ ] **Publish DPO Contact Details:** Add real `[DPO EMAIL]` and `[DPO PHONE NUMBER]` to [`PRIVACY_NOTICE.md`](./PRIVACY_NOTICE.md) and website footer/privacy page.
- [ ] **NDPC Registration (If Qualifying as DCPMI — NDPA s.44 & GAID Art. 9):**
  - [ ] Create organisation account on the official NDPC registration portal (`https://ndpc.gov.ng`).
  - [ ] Submit controller details, processing categories, DPO contact details, and tier classification (OHL / EHL / UHL) within **6 months** of meeting DCPMI criteria.
  - [ ] Verify applicable registration fee from the current NDPC Schedule 10 / portal fee table (do not rely on outdated secondary summaries).
  - [ ] Record registration number: **`[NDPC REGISTRATION NUMBER — PENDING]`** and registration date: **`[YYYY-MM-DD]`**.
  - [ ] Calendar **60-day change notification rule** (notify NDPC within 60 days of any material change in registration details, DPO identity, or tier upgrade).

### 4.2 NDPC-Licensed DPCO Engagement & Compliance Audit Return Checklist (NDPA s.33 & GAID Art. 10)

- [ ] **Verify DPCO Licence Status (NDPA s.33):** Before paying or engaging any firm as DPCO (`[DPCO FIRM NAME]`), verify that the firm appears with an **active, unexpired licence** on the NDPC's official published list of licensed DPCOs.
- [ ] **Scope DPCO Engagement Letter:** Confirm deliverables include:
  - Verification of DPO semi-annual reports and Record of Processing Activities (RoPA);
  - Risk-based compliance audit of people, processes, and cloud systems (GAID Art. 10(1)–(5));
  - Completion and filing of the **Compliance Audit Return (CAR)** on the **GAID Schedule 2** template (required for UHL/EHL; confirm OHL applicability with DPCO);
  - Review of [`DPIA.md`](./DPIA.md) and EU cross-border transfer documentation.
- [ ] **Track Statutory CAR Filing Deadlines (GAID Art. 7(b) & Art. 10(7)–(9)):**
  - **Entities established after 12 June 2023:** First CAR due **within 15 months of establishment / commencement of business**, and **annually** thereafter (confirm exact due date with DPCO/NDPC portal upon registration).
  - **Entities established on or before 12 June 2023:** Annual CAR due **not later than 31 March** each year.
  - **Late-Filing Penalty Awareness (GAID Art. 10(9)):** Failure to file CAR when due attracts an administrative surcharge of **50% of the stipulated CAR filing fee** in addition to the filing fee itself, plus potential enforcement action.
- [ ] **Semi-Annual DPO Internal Reports (GAID Art. 7(e) & Art. 12–13):**
  - [ ] Compile semi-annual compliance report every **6 months** (assessing privacy notices, data categories, vendor DPAs, EU region pinning, DSR/SNAG logs, retention purges, and breach register).
  - [ ] Submit to designated RoPA receiving officer at management level, obtain written acknowledgment, and archive in RoPA for DPCO inspection.
- [ ] **Annual Staff Sensitisation & Training (GAID Art. 7):**
  - [ ] Conduct initial NDPA/GAID privacy & security training for all founders, developers, and artist reviewers within **6 months** of launch and **annually** thereafter; retain attendance/completion records for DPCO audit.

---

## Part 5: Compliance Tracking Registry (Internal)

| Item | Status | Reference / Owner | Next Review / Due Date |
|---|---|---|---|
| **DPO Designation Executed (s.32)** | `[PENDING]` | `[DPO FULL NAME]` | `[BEFORE PHASE 2 PROD]` |
| **NDPC Certified DPO Credential Confirmed (GAID Art. 28)** | `[PENDING]` | `[CREDENTIAL REF]` | `[BEFORE GATE 2 / GATE 3]` |
| **DCPMI Tier Classification Memo (GAID Sched. 7)** | `[PENDING]` | `[FOUNDER / LEGAL COUNSEL]` | `[GATE 1 EXIT]` |
| **NDPC Registration (s.44 / GAID Art. 9)** | `[PENDING THRESHOLD / FILING]` | `[NDPC REG NO.]` | `[WITHIN 6 MO OF QUALIFYING]` |
| **Licensed DPCO Engaged (s.33)** | `[PENDING]` | `[DPCO FIRM NAME & LICENCE NO.]` | `[BEFORE EHL/UHL OR FIRST CAR]` |
| **First Semi-Annual DPO Report (RoPA)** | `[NOT STARTED]` | `[DPO FULL NAME]` | `[LAUNCH DATE + 6 MONTHS]` |
| **First Compliance Audit Return (CAR)** | `[NOT STARTED]` | `[DPCO FIRM NAME]` | `[ESTABLISHMENT + 15 MONTHS / PER TIER]` |
