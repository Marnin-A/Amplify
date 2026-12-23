import Link from 'next/link';
import { listPublicArtists, isProvisionalPublicScoreEnabled } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

function formatDateShort(iso: string | null): string {
  if (!iso) return 'No snapshot date';
  return iso.slice(0, 10);
}

export default async function HomePage({
  searchParams
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  const sp = await searchParams;
  const selectedCity = sp.city?.trim() || null;

  const [allResult, filteredResult, provisionalFlag] = await Promise.all([
    listPublicArtists({ limit: 100 }),
    listPublicArtists({ city: selectedCity, limit: 50 }),
    isProvisionalPublicScoreEnabled()
  ]);

  const cities = Array.from(
    new Set(allResult.items.map((a) => a.city).filter((c): c is string => Boolean(c)))
  ).sort();

  const showingSynthetic = filteredResult.items.some((a) => a.isSynthetic);

  return (
    <div>
      <p className="eyebrow">UG SIGNAL INDEX &middot; PHASE 2 LEAN LAUNCH</p>
      <h1 className="page-title">Transparent Nigerian Underground Artist Index</h1>
      <p className="lead">
        Every metric carries a source receipt, measurement window, observed date, and confidence
        grade (A&ndash;D). Under Launch Choice B, scores stay hidden until an artist has at least
        two comparable reviewed snapshots 21+ days apart and 60%+ pillar coverage.
      </p>

      {showingSynthetic && (
        <div className="banner banner-warning" role="status">
          <strong className="mono">SYNTHETIC DEMO DATA ACTIVE:</strong> This environment is
          displaying clearly labelled synthetic Nigerian underground placeholder profiles
          (<code>dataSource: synthetic-demo</code>). Zero real artist metrics or real IDs are
          shown.
        </div>
      )}

      {!provisionalFlag && (
        <div className="banner" role="note">
          <strong className="mono">PRE-GATE 2 POSTURE:</strong> Feature flag{' '}
          <code>provisional_public_score</code> is <code>false</code>. Grade C self-reported scores
          remain hidden publicly (<code>score: null</code>, <code>insufficient_data</code>) until
          Gate 2 sign-off.
        </div>
      )}

      <div className="filter-bar" role="navigation" aria-label="Filter artists by city">
        <Link
          href="/"
          className={`filter-pill ${!selectedCity ? 'filter-pill-active' : ''}`}
        >
          All Cities ({allResult.total})
        </Link>
        {cities.map((city) => (
          <Link
            key={city}
            href={`/?city=${encodeURIComponent(city)}`}
            className={`filter-pill ${selectedCity?.toLowerCase() === city.toLowerCase() ? 'filter-pill-active' : ''}`}
          >
            {city}
          </Link>
        ))}
      </div>

      {filteredResult.items.length === 0 ? (
        <div className="card">
          <h2 className="card-title">No artists matched this filter</h2>
          <p className="muted">
            Clear the city filter or{' '}
            <Link href="/apply" className="inline-link">
              claim an artist profile
            </Link>{' '}
            to submit reviewed first-party evidence.
          </p>
        </div>
      ) : (
        <div className="grid grid-2">
          {filteredResult.items.map((artist) => {
            const scoreBadgeClass =
              artist.signal.status === 'verified'
                ? 'badge-verified'
                : artist.signal.status === 'provisional'
                  ? 'badge-provisional'
                  : 'badge-insufficient';

            return (
              <Link
                key={artist.id}
                href={`/artists/${artist.slug}`}
                className="card card-interactive"
              >
                <div className="card-head">
                  <div>
                    <h2 className="card-title">{artist.name}</h2>
                    <div className="muted">
                      {artist.city ?? 'Nigeria'} &middot;{' '}
                      {artist.genres.length > 0 ? artist.genres.join(' · ') : 'Unclassified'}
                    </div>
                  </div>
                  <div className="mono">
                    {artist.signal.score !== null ? (
                      <div className="score-figure">{Math.round(artist.signal.score)}</div>
                    ) : (
                      <div className="score-figure score-figure-muted">&mdash;</div>
                    )}
                  </div>
                </div>

                <div className="badge-row">
                  {artist.isSynthetic && (
                    <span className="badge badge-synthetic">Synthetic Demo</span>
                  )}
                  <span className={`badge ${scoreBadgeClass}`}>{artist.signal.displayLabel}</span>
                  {artist.signal.isSelfReported && (
                    <span className="badge badge-provisional">Self-Reported (Grade C)</span>
                  )}
                  {artist.verification.accountOwnership && (
                    <span className="badge badge-verified">Account Verified</span>
                  )}
                  {!artist.verification.identity && (
                    <span className="badge">Identity Unverified</span>
                  )}
                </div>

                <div className="meta-list">
                  <span>Coverage: {Math.round(artist.signal.coverage * 100)}%</span>
                  <span>As of: {formatDateShort(artist.latestObservedAt)}</span>
                  <span>
                    Leaderboard: {artist.signal.leaderboardEligible ? 'Eligible' : 'Excluded'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
