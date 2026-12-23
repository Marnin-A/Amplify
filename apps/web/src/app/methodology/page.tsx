import Link from 'next/link';
import { UG_SIGNAL_MODEL_V1 } from '@/lib/signal-score.ts';

export default function MethodologyPage() {
  return (
    <div>
      <p className="eyebrow">MODEL GOVERNANCE &middot; {UG_SIGNAL_MODEL_V1.version}</p>
      <h1 className="page-title">UG Signal Score Methodology</h1>
      <p className="lead">
        The UG Signal Score is a transparent 0&ndash;100 relative audience index within a declared
        Nigerian cohort. It is <strong>not</strong> a monetary valuation, investment rating, or
        prediction of revenue.
      </p>

      <section className="section">
        <h2 className="section-title">Three Separate Numbers &mdash; Never Mixed</h2>
        <div className="grid grid-3">
          <div className="card">
            <h3 className="card-title">1. UG Signal Score</h3>
            <p className="muted">
              Relative observed audience &amp; momentum index (0&ndash;100) within a cohort. Public
              only when data rights, 60% coverage, and 21-day snapshot rules are satisfied.
            </p>
          </div>
          <div className="card">
            <h3 className="card-title">2. UG Commercial View</h3>
            <p className="muted">
              Private-by-default currency range based solely on verified royalty statements,
              rights contracts, and qualified reviewer sign-off. Never inferred from streams.
            </p>
          </div>
          <div className="card">
            <h3 className="card-title">3. Fan Level</h3>
            <p className="muted">
              Non-financial in-app fan activity (Phase 4, post-DPIA). Money can never buy rank or
              influence an artist&apos;s Signal Score.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">Four Weighted Pillars (v1.0)</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Pillar</th>
                <th>Weight</th>
                <th>Inputs</th>
                <th>Guardrails</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>Audience Depth</strong>
                </td>
                <td className="mono">35%</td>
                <td>
                  Streaming listeners (Spotify for Artists / licensed), Boomplay plays, Audiomack
                  plays, YouTube subscribers, followers.
                </td>
                <td className="muted">
                  Never sum listeners across artists or platforms; streaming weighted highest.
                </td>
              </tr>
              <tr>
                <td>
                  <strong>Engagement Quality</strong>
                </td>
                <td className="mono">25%</td>
                <td>
                  Follower-to-listener ratio, median Instagram engagement, median YouTube like
                  rate, first-party save rate.
                </td>
                <td className="muted">Median (not mean) with minimum denominator floors.</td>
              </tr>
              <tr>
                <td>
                  <strong>Momentum</strong>
                </td>
                <td className="mono">25%</td>
                <td>Same-source 28&ndash;90 day change combining signed log delta + capped %.</td>
                <td className="muted">
                  Strictly requires &ge;2 comparable snapshots &ge;21 days apart from the same
                  source.
                </td>
              </tr>
              <tr>
                <td>
                  <strong>Discovery Breadth</strong>
                </td>
                <td className="mono">15%</td>
                <td>Verified active platforms, YouTube views, Shazam counts, playlist adds.</td>
                <td className="muted">Platform count capped at 6; empty accounts excluded.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">Normalisation &amp; Launch Choice B Rules</h2>
        <div className="card">
          <ol>
            <li>
              Apply <code>log1p()</code> to heavy-tailed count metrics (listeners, plays,
              subscribers, views).
            </li>
            <li>
              Winsorise transformed cohort values at the <strong>5th and 95th percentiles</strong>{' '}
              to prevent single outliers from dominating.
            </li>
            <li>
              Convert to cohort percentile rank: <code>100 &times; (rank &minus; 0.5) / N</code>{' '}
              (midrank for ties).
            </li>
            <li>
              <strong>Missing data is never substituted with zero.</strong> If available pillar
              weight coverage is below <strong>60%</strong>, the API returns{' '}
              <code>score: null</code> and <code>status: &quot;insufficient_data&quot;</code>.
            </li>
            <li>
              <strong>Launch Choice B:</strong> Grade D observations are excluded unconditionally.
              Grade C (self-reported) reviewed artist evidence requires &ge;2 comparable snapshots
              &ge;21 days apart AND &ge;60% coverage to produce a{' '}
              <strong>Provisional (self-reported)</strong> score (
              <code>leaderboardEligible: false</code>). Only Grade A/B data with written{' '}
              <code>publicDisplay: &quot;allowed&quot;</code> unlocks{' '}
              <code>status: &quot;verified&quot;</code> and headline leaderboards.
            </li>
          </ol>
          <p className="muted">
            Bands: <strong>Early</strong> (0&ndash;39), <strong>Building</strong> (40&ndash;59),{' '}
            <strong>Breaking</strong> (60&ndash;74), <strong>Leading</strong> (75&ndash;89),{' '}
            <strong>Flagship</strong> (90&ndash;100). Review active source rights in the{' '}
            <Link href="/data-sources" className="inline-link">
              Data Sources Register
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
