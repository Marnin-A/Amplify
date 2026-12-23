import Link from 'next/link';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { ArtistMonogramStamp } from '@/components/PosterMarks';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { isProvisionalPublicScoreEnabled, listPublicArtists } from '@/lib/data-service';

export const dynamic = 'force-dynamic';

function formatDateShort(iso: string | null): string {
  if (!iso) return 'No snapshot';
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
    <div className="flex flex-col">
      {/* COBALT HERO COMPARTMENT */}
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-blue px-5 py-8 sm:px-8 sm:py-10">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-poster-cream/90">
          UG SIGNAL INDEX &middot; PHASE 2 LEAN LAUNCH
        </p>

        <h1 className="mt-3 font-display text-5xl uppercase leading-[0.94] tracking-[0.02em] poster-text-hero sm:text-6xl md:text-7xl">
          UG SIGNAL
          <br />
          INDEX
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-relaxed text-poster-cream/95 sm:text-lg">
          Every metric carries a source receipt, measurement window, observed date, and confidence
          grade (A&ndash;D). Under Launch Choice B, scores stay hidden until an artist has at least
          two comparable reviewed snapshots 21+ days apart and 60%+ pillar coverage.
        </p>

        {/* Crisp Tabular KPI Strip */}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[4px] border-2 border-poster-navy bg-poster-cream p-3 shadow-poster-sm">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-poster-navy/70">
              Artists Indexed
            </div>
            <div className="mt-1 font-display text-3xl text-poster-navy tabular-nums">
              {allResult.total}
            </div>
          </div>

          <div className="rounded-[4px] border-2 border-poster-navy bg-poster-mint p-3 shadow-poster-sm">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-poster-navy/75">
              Coverage Floor
            </div>
            <div className="mt-1 font-display text-3xl text-poster-navy tabular-nums">60%</div>
          </div>

          <div className="rounded-[4px] border-2 border-poster-navy bg-poster-pink p-3 shadow-poster-sm">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-poster-navy/75">
              Snapshot Span
            </div>
            <div className="mt-1 font-display text-3xl text-poster-navy tabular-nums">21d+</div>
          </div>

          <div className="rounded-[4px] border-2 border-poster-navy bg-poster-navy p-3 text-poster-cream shadow-poster-sm">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-poster-cream/70">
              Launch Mode
            </div>
            <div className="mt-1 font-display text-2xl text-poster-amber">CHOICE B</div>
          </div>
        </div>
      </section>

      {/* CREAM + NAVY '&' EDITORIAL RIBBON */}
      <section className="grid grid-cols-1 border-b-[3px] border-poster-navy md:grid-cols-[1fr_140px]">
        <div className="poster-grain flex flex-col justify-between gap-4 bg-poster-cream px-5 py-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="font-script text-4xl leading-none poster-text-script sm:text-5xl">
              underground
            </span>
            <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-poster-navy">
              Provenance-Backed &middot; Non-Valuation Index
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="default">
              <Link href="/apply">Claim Profile</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/methodology">Methodology</Link>
            </Button>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="poster-grain hidden items-center justify-center border-l-[3px] border-poster-navy bg-poster-navy md:flex"
        >
          <span className="font-display text-7xl leading-none text-poster-pink">&amp;</span>
        </div>
      </section>

      {/* MINT ROSTER COMPARTMENT */}
      <section className="poster-grain flex-1 bg-poster-mint px-5 py-7 sm:px-8 sm:py-9">
        {/* Honest Status Banners */}
        <div className="mb-6 flex flex-col gap-3">
          {showingSynthetic && (
            <Alert variant="warning">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Synthetic Demo Data Active</AlertTitle>
              <AlertDescription>
                This environment displays clearly labelled synthetic Nigerian underground
                placeholder profiles (<code>dataSource: synthetic-demo</code>). Zero real artist
                metrics or real IDs are shown.
              </AlertDescription>
            </Alert>
          )}

          {!provisionalFlag && (
            <Alert variant="default">
              <ShieldCheck className="h-4 w-4" />
              <AlertTitle>Pre-Gate 2 Posture</AlertTitle>
              <AlertDescription>
                Feature flag <code>provisional_public_score</code> is <code>false</code>. Grade C
                self-reported scores remain hidden publicly (<code>score: null</code>,{' '}
                <code>insufficient_data</code>) until Gate 2 sign-off.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Section Heading + City Filters */}
        <div className="mb-6 flex flex-col justify-between gap-4 border-b-2 border-poster-navy pb-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-poster-navy/75">
              COHORT DIRECTORY &middot; NG-UNDERGROUND
            </p>
            <h2 className="mt-1 font-display text-4xl uppercase leading-none tracking-[0.02em] poster-text-block sm:text-5xl">
              ARTIST ROSTER
            </h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="navigation"
            aria-label="Filter artists by city"
          >
            <Button
              asChild
              size="sm"
              variant={!selectedCity ? 'navy' : 'cream'}
            >
              <Link href="/">All Cities ({allResult.total})</Link>
            </Button>
            {cities.map((city) => {
              const active = selectedCity?.toLowerCase() === city.toLowerCase();
              return (
                <Button key={city} asChild size="sm" variant={active ? 'navy' : 'cream'}>
                  <Link href={`/?city=${encodeURIComponent(city)}`}>{city}</Link>
                </Button>
              );
            })}
          </div>
        </div>

        {/* Artist Tiles Grid */}
        {filteredResult.items.length === 0 ? (
          <Card tone="paper">
            <CardHeader>
              <CardTitle>No artists matched this filter</CardTitle>
              <CardDescription>
                Clear the city filter or{' '}
                <Link
                  href="/apply"
                  className="font-bold text-poster-blue underline decoration-2 underline-offset-4 hover:text-poster-vermilion"
                >
                  claim an artist profile
                </Link>{' '}
                to submit reviewed first-party evidence.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredResult.items.map((artist) => {
              const statusBadgeVariant =
                artist.signal.status === 'verified'
                  ? 'verified'
                  : artist.signal.status === 'provisional'
                    ? 'provisional'
                    : 'insufficient';

              const coveragePct = Math.round(artist.signal.coverage * 100);
              const progressTone =
                coveragePct >= 75 ? 'mint' : coveragePct >= 60 ? 'amber' : 'vermilion';

              return (
                <Link
                  key={artist.id}
                  href={`/artists/${artist.slug}`}
                  className="block rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-poster-navy focus-visible:ring-offset-2 focus-visible:ring-offset-poster-mint"
                >
                  <Card tone="paper" interactive className="h-full">
                    <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <ArtistMonogramStamp name={artist.name} />
                        <div className="min-w-0">
                          <CardTitle className="truncate text-lg sm:text-xl">
                            {artist.name}
                          </CardTitle>
                          <CardDescription className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.04em]">
                            {artist.city ?? 'Nigeria'} &middot;{' '}
                            {artist.genres.length > 0 ? artist.genres.join(' · ') : 'Unclassified'}
                          </CardDescription>
                        </div>
                      </div>

                      <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-[4px] border-2 border-poster-navy bg-poster-cream shadow-poster-sm">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-poster-navy/65">
                          Score
                        </span>
                        <span className="font-display text-2xl leading-none tabular-nums text-poster-navy">
                          {artist.signal.score !== null ? Math.round(artist.signal.score) : '—'}
                        </span>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap gap-1.5">
                        {artist.isSynthetic && <Badge variant="synthetic">Synthetic Demo</Badge>}
                        <Badge variant={statusBadgeVariant}>{artist.signal.displayLabel}</Badge>
                        {artist.signal.isSelfReported && (
                          <Badge variant="provisional">Self-Reported (Grade C)</Badge>
                        )}
                        {artist.verification.accountOwnership && (
                          <Badge variant="verified">Account Verified</Badge>
                        )}
                        {!artist.verification.identity && (
                          <Badge variant="default">Identity Unverified</Badge>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase text-poster-navy/80">
                          <span>Pillar Coverage</span>
                          <span className="tabular-nums">{coveragePct}%</span>
                        </div>
                        <Progress
                          value={coveragePct}
                          tone={progressTone}
                          label={`${artist.name} pillar coverage ${coveragePct}%`}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-poster-navy/20 pt-3 font-mono text-[11px] text-poster-navy/80">
                        <span>As of: {formatDateShort(artist.latestObservedAt)}</span>
                        <span className="font-bold uppercase">
                          Board: {artist.signal.leaderboardEligible ? 'Eligible' : 'Excluded'}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
