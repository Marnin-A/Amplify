export default function PrivacyPage() {
  return (
    <div>
      <p className="eyebrow">NDPA 2023 &middot; PRIVACY NOTICE (VERSION ndpa-2026-v1)</p>
      <h1 className="page-title">Plain-English Privacy Notice</h1>
      <p className="lead">
        UG MARKET collects only the minimum personal data needed to verify artist profile claims,
        review submitted metric evidence, and resolve disputes under the Nigeria Data Protection
        Act 2023 (NDPA 2023).
      </p>

      <div className="grid grid-2">
        <div className="card">
          <h2 className="card-title">What We Collect &amp; Lawful Basis</h2>
          <ul>
            <li>
              <strong>Artist applicants:</strong> Artist name, contact email, optional phone,
              city, genre, platform links, and uploaded analytics exports/statements.
            </li>
            <li>
              <strong>Lawful basis:</strong> Explicit recorded consent (NDPA s.25) and contract /
              service verification for claimed artist profiles.
            </li>
            <li>
              <strong>Data minimisation:</strong> We do <strong>not</strong> collect BVN, NIN,
              bank accounts, or payment details in Phase 2.
            </li>
          </ul>
        </div>

        <div className="card">
          <h2 className="card-title">EU Hosting &amp; Cross-Border Transfers</h2>
          <ul>
            <li>
              Web compute, PostgreSQL storage, and private evidence buckets are hosted in the{' '}
              <strong>European Union (Frankfurt / Western Europe)</strong>.
            </li>
            <li>
              Cross-border transfers from Nigeria are documented under NDPA ss.41&ndash;43 with
              processor data-processing agreements and encryption in transit and at rest.
            </li>
            <li>Zero third-party ad trackers, tracking pixels, or data brokering.</li>
          </ul>
        </div>

        <div className="card">
          <h2 className="card-title">Retention &amp; Breach Response</h2>
          <ul>
            <li>
              <strong>Evidence files:</strong> Stored in a private R2 bucket with an explicit{' '}
              <code>retention_until</code> date (default 180 days) and short-lived signed URLs.
            </li>
            <li>
              <strong>Rejected applications:</strong> Applicant PII is scheduled for deletion
              after 90 days; only non-personal aggregate counts are retained.
            </li>
            <li>
              <strong>Breach response:</strong> In accordance with NDPA s.40(2), high-risk
              breaches are reported to the NDPC within <strong>72 hours</strong> of awareness.
            </li>
          </ul>
        </div>

        <div className="card">
          <h2 className="card-title">Your Rights &amp; DPO Contact</h2>
          <ul>
            <li>
              Access, rectification, erasure, restriction, data portability (JSON/CSV export),
              withdrawal of consent, and the <strong>right to opt out of public ranking</strong>.
            </li>
            <li>
              <strong>Data Protection Officer (Placeholder &mdash; Gate 1):</strong> [DPO Name /
              Licensed DPCO — dpo@example.com].
            </li>
            <li>
              <strong>Data Controller Entity (Placeholder &mdash; Gate 1):</strong> [UG MARKET
              Legal Entity Name, Nigeria].
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
