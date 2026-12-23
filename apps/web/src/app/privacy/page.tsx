import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PrivacyPage() {
  return (
    <div className="flex flex-col">
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-blue px-5 py-7 sm:px-8 sm:py-9">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-poster-cream/90">
          NDPA 2023 &middot; PRIVACY NOTICE (ndpa-2026-v1)
        </p>
        <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] tracking-[0.02em] poster-text-hero sm:text-5xl">
          PRIVACY &amp; RIGHTS
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-poster-cream/95 sm:text-base">
          UG Market collects only the minimum personal data needed to verify artist profile claims,
          review submitted metric evidence, and resolve disputes under the Nigeria Data Protection
          Act 2023 (NDPA 2023).
        </p>
      </section>

      <section className="poster-grain bg-poster-cream px-5 py-7 sm:px-8 sm:py-9">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card tone="paper">
            <CardHeader>
              <CardTitle className="text-lg">What We Collect &amp; Lawful Basis</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                <li>
                  <strong>Artist applicants:</strong> Artist name, contact email, optional phone,
                  city, genre, platform links, and uploaded analytics exports/statements.
                </li>
                <li>
                  <strong>Lawful basis:</strong> Explicit recorded consent (NDPA s.25) and contract
                  / service verification for claimed artist profiles.
                </li>
                <li>
                  <strong>Data minimisation:</strong> We do <strong>not</strong> collect BVN, NIN,
                  bank accounts, or payment details in Phase 2.
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card tone="mint">
            <CardHeader>
              <CardTitle className="text-lg">EU Hosting &amp; Cross-Border Transfers</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                <li>
                  Web compute, PostgreSQL storage, and private evidence buckets are pinned to the{' '}
                  <strong>European Union (Frankfurt / Western Europe)</strong>.
                </li>
                <li>
                  Cross-border transfers from Nigeria are documented under NDPA ss.41&ndash;43 with
                  processor data-processing agreements and encryption in transit and at rest.
                </li>
                <li>Zero third-party ad trackers, tracking pixels, or data brokering.</li>
              </ul>
            </CardContent>
          </Card>

          <Card tone="paper">
            <CardHeader>
              <CardTitle className="text-lg">Retention &amp; Breach Response</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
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
            </CardContent>
          </Card>

          <Card tone="pink">
            <CardHeader>
              <CardTitle className="text-lg">Your Rights &amp; Governance</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                <li>
                  Access, rectification, erasure, restriction, data portability (JSON/CSV export),
                  withdrawal of consent, and the <strong>right to opt out of public ranking</strong>.
                </li>
                <li>
                  <strong>Founding Team Governance:</strong> Two founders &mdash; Dev Co-founder
                  (Builder &amp; Ops/Incident Tech Lead) and Legal Co-founder (Legal, Privacy &amp;
                  Artist-Review Compliance Lead).
                </li>
                <li>
                  <strong>Data Controller / DPO (Placeholders &mdash; Gate 1 Execution):</strong>{' '}
                  [UG Market Legal Entity Name, Nigeria] &middot; [DPO Name / Licensed DPCO &mdash;
                  dpo@example.com].
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
