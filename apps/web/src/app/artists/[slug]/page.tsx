import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicArtistBySlug } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

function formatNumber(value: number, unit: string): string {
  if (unit === 'ratio') {
    return `${(value * 100).toFixed(1)}%`;
  }
  return new Intl.NumberFormat('en-NG').format(value);
}

export default async function ArtistDetailPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { artist } = await getPublicArtistBySlug(slug);

  if (!artist) {
    notFound();
  }

  const scoreStatusClass =
    artist.signal.status === 'verified'
      ? 'badge-verified'
      : artist.signal.status === 'provisional'
        ? 'badge-provisional'
        : 'badge-insufficient';

  const gaps: string[] = [];
  if (!artist.verification.identity) gaps.push('Artist legal identity not yet verified.');
  if (!artist.verification.metricSource)
    gaps.push('No Grade A/B licensed or audited metric source ingested yet (self-reported only).');
  if (artist.signal.coverage < 0.6)
    gaps.push(
      `Pillar coverage is ${Math.round(artist.signal.coverage * 100)}% (minimum 60% required; missing metrics are never zero-filled).`
    );
  if (
    artist.signal.comparableSnapshotSpanDays === null ||
    artist.signal.comparableSnapshotSpanDays < 21
  ) {
    gaps.push('Requires at least 2 comparable reviewed snapshots 21+ days apart for momentum.');
  }

  return (
    <div>
      <p className="eyebrow">
        <Link href="/" className="inline-link">
          &larr; Artist Index
        </Link>{' '}
        &middot; PROFILE RECEIPTS
      </p>

      <h1 className="page-title">{artist.name}</h1>
      <p className="lead">{artist.bio ?? 'No verified biography on file yet.'}</p>

      {artist.isSynthetic && (
        <div className="banner banner-warning" role="status">
          <strong className="mono">SYNTHETIC DEMO PROFILE:</strong> {artist.syntheticNotice}
        </div>
      )}

      {/* Four separate verification statuses per BLUEPRINT.md §4.5 */}
      <section className="section">
        <h2 className="section-title">Verification Status (Four Separate Checks)</h2>
        <div className="badge-row">
          <span
            className={`badge ${artist.verification.identity ? 'badge-verified' : 'badge-insufficient'}`}
          >
            Identity: {artist.verification.identity ? 'Verified' : 'Unverified'}
          </span>
          <span
            className={`badge ${artist.verification.accountOwnership ? 'badge-verified' : 'badge-insufficient'}`}
          >
            Account Ownership: {artist.verification.accountOwnership ? 'Verified' : 'Pending'}
          </span>
          <span
            className={`badge ${artist.verification.metricSource ? 'badge-verified' : 'badge-provisional'}`}
          >
            Metric Source: {artist.verification.metricSource ? 'Grade A/B' : 'Self-Reported / None'}
          </span>
          <span
            className={`badge ${artist.verification.financials ? 'badge-verified' : 'badge-insufficient'}`}
          >
            Financials: {artist.verification.financials ? 'Reviewed (Private)' : 'Not Submitted'}
          </span>
        </div>
      </section>

      {/* UG Signal Score v1.0 Card */}
      <section className="section">
        <h2 className="section-title">UG Signal Score ({artist.signal.modelVersion})</h2>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="badge-row">
                <span className={`badge ${scoreStatusClass}`}>{artist.signal.displayLabel}</span>
                {artist.signal.band && (
                  <span className="badge">Band: {artist.signal.band}</span>
                )}
                {artist.signal.confidence && (
                  <span className="badge">Confidence: Grade {artist.signal.confidence}</span>
                )}
                <span className="badge">
                  Leaderboard: {artist.signal.leaderboardEligible ? 'Eligible' : 'Excluded'}
                </span>
              </div>
              {artist.signal.reason && (
                <p className="muted">{artist.signal.reason}</p>
              )}
            </div>
            <div className="mono">
              {artist.signal.score !== null ? (
                <div className="score-figure">{artist.signal.score.toFixed(1)} / 100</div>
              ) : (
                <div className="score-figure score-figure-muted">null</div>
              )}
            </div>
          </div>

          <div className="grid grid-2">
            {artist.signal.breakdown.map((pillar) => (
              <div key={pillar.pillar} className="card">
                <div className="mono">
                  <strong>{pillar.pillar.replace(/_/g, ' ')}</strong> (
                  {Math.round(pillar.weight * 100)}%)
                </div>
                <div className="muted">
                  {pillar.available && pillar.score !== null
                    ? `Percentile: ${pillar.score.toFixed(1)} / 100 (${pillar.metrics.length} metric${pillar.metrics.length === 1 ? '' : 's'})`
                    : 'Missing — not substituted with 0'}
                </div>
              </div>
            ))}
          </div>

          <div className="meta-list">
            <span>Coverage: {Math.round(artist.signal.coverage * 100)}%</span>
            <span>Cohort: {artist.signal.cohort}</span>
            <span>
              Snapshot span:{' '}
              {artist.signal.comparableSnapshotSpanDays !== null
                ? `${artist.signal.comparableSnapshotSpanDays} days`
                : 'Single wave / <21 days'}
            </span>
            <span>As of: {artist.signal.asOf ? artist.signal.asOf.slice(0, 10) : 'N/A'}</span>
          </div>
        </div>
      </section>

      {/* Metric Provenance Receipts */}
      <section className="section">
        <h2 className="section-title">Metric Receipts &amp; Provenance</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Observed Value</th>
                <th>Observed Date</th>
                <th>Source &amp; Confidence</th>
                <th>What This Is Not</th>
              </tr>
            </thead>
            <tbody>
              {artist.metrics.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    No publicly displayable metric snapshots recorded yet.
                  </td>
                </tr>
              ) : (
                artist.metrics.map((metric) => (
                  <tr key={metric.id}>
                    <td>
                      <strong>{metric.label}</strong>
                      <div className="mono muted">{metric.key}</div>
                    </td>
                    <td className="mono">
                      {formatNumber(metric.value, metric.unit)} {metric.unit}
                      {metric.isEstimate && <div className="muted">(rounded / estimate)</div>}
                    </td>
                    <td className="mono">{metric.observedAt.slice(0, 10)}</td>
                    <td>
                      <div>{metric.source}</div>
                      <div className="badge-row">
                        <span
                          className={`badge ${metric.confidence === 'C' ? 'badge-provisional' : 'badge-verified'}`}
                        >
                          Grade {metric.confidence}
                        </span>
                        {metric.confidence === 'C' && (
                          <span className="badge badge-provisional">Self-Reported</span>
                        )}
                      </div>
                    </td>
                    <td className="muted">{metric.whatItIsNot || metric.note || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Gap List & Dispute Notice */}
      <section className="section">
        <h2 className="section-title">Data Gaps &amp; Artist Rights</h2>
        <div className="card">
          <ul>
            {gaps.length === 0 ? (
              <li>All Launch Choice B coverage and history thresholds are currently met.</li>
            ) : (
              gaps.map((gap) => <li key={gap}>{gap}</li>)
            )}
          </ul>
          <p className="muted">
            Are you this artist or manager? You have the right to submit corrections with evidence,
            export your records, or opt out of public ranking without penalty. See{' '}
            <Link href="/privacy" className="inline-link">
              NDPA Privacy &amp; Rights
            </Link>{' '}
            or{' '}
            <Link href="/apply" className="inline-link">
              claim this profile
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
