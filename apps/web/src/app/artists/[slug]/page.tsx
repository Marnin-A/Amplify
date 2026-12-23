import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { ArtistMonogramStamp } from '@/components/PosterMarks';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { getPublicArtistBySlug } from '@/lib/data-service';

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

  const scoreBadgeVariant =
    artist.signal.status === 'verified'
      ? 'verified'
      : artist.signal.status === 'provisional'
        ? 'provisional'
        : 'insufficient';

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

  const coveragePct = Math.round(artist.signal.coverage * 100);

  return (
    <div className="flex flex-col">
      {/* COBALT ARTIST HERO */}
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-blue px-5 py-7 sm:px-8 sm:py-9">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="cream" size="sm">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Index
            </Link>
          </Button>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-poster-cream/90">
            PROFILE RECEIPTS &middot; {artist.signal.modelVersion}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex items-start gap-4">
            <ArtistMonogramStamp name={artist.name} className="h-16 w-16 text-2xl shadow-poster" />
            <div>
              <h1 className="font-display text-4xl uppercase leading-none tracking-[0.02em] poster-text-hero sm:text-5xl">
                {artist.name}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-poster-cream/95 sm:text-base">
                {artist.bio ?? 'No verified biography on file yet.'}
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-[4px] border-2 border-poster-navy bg-poster-cream px-5 py-4 text-center shadow-poster">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-poster-navy/70">
              UG Signal Score
            </div>
            <div className="mt-1 font-display text-4xl leading-none tabular-nums text-poster-navy">
              {artist.signal.score !== null ? artist.signal.score.toFixed(1) : 'null'}
            </div>
            <div className="mt-1 font-mono text-[10px] font-bold uppercase text-poster-navy/65">
              {artist.signal.score !== null ? 'Out of 100' : 'Hidden under Choice B'}
            </div>
          </div>
        </div>
      </section>

      {/* CREAM VERIFICATION STAMP STRIP */}
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-cream px-5 py-5 sm:px-8">
        {artist.isSynthetic && (
          <Alert variant="warning" className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Synthetic Demo Profile</AlertTitle>
            <AlertDescription>{artist.syntheticNotice}</AlertDescription>
          </Alert>
        )}

        <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-poster-navy/75">
          Verification Status (Four Separate Checks)
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge variant={artist.verification.identity ? 'verified' : 'insufficient'}>
            Identity: {artist.verification.identity ? 'Verified' : 'Unverified'}
          </Badge>
          <Badge variant={artist.verification.accountOwnership ? 'verified' : 'insufficient'}>
            Account Ownership: {artist.verification.accountOwnership ? 'Verified' : 'Pending'}
          </Badge>
          <Badge variant={artist.verification.metricSource ? 'verified' : 'provisional'}>
            Metric Source: {artist.verification.metricSource ? 'Grade A/B' : 'Self-Reported / None'}
          </Badge>
          <Badge variant={artist.verification.financials ? 'verified' : 'insufficient'}>
            Financials: {artist.verification.financials ? 'Reviewed (Private)' : 'Not Submitted'}
          </Badge>
        </div>
      </section>

      {/* MINT SCORE BREAKDOWN SECTION */}
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-mint px-5 py-7 sm:px-8">
        <div className="mb-5">
          <h2 className="font-display text-3xl uppercase leading-none poster-text-block sm:text-4xl">
            SCORE BREAKDOWN
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant={scoreBadgeVariant}>{artist.signal.displayLabel}</Badge>
            {artist.signal.band && <Badge variant="default">Band: {artist.signal.band}</Badge>}
            {artist.signal.confidence && (
              <Badge variant="cobalt">Confidence: Grade {artist.signal.confidence}</Badge>
            )}
            <Badge variant="default">
              Leaderboard: {artist.signal.leaderboardEligible ? 'Eligible' : 'Excluded'}
            </Badge>
          </div>
          {artist.signal.reason && (
            <p className="mt-3 max-w-3xl text-sm font-medium text-poster-navy/85">
              {artist.signal.reason}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {artist.signal.breakdown.map((pillar) => {
            const pScore =
              pillar.available && pillar.score !== null ? Math.round(pillar.score) : 0;
            return (
              <Card key={pillar.pillar} tone="paper">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      {pillar.pillar.replace(/_/g, ' ')}
                    </CardTitle>
                    <Badge variant="default">{Math.round(pillar.weight * 100)}% wt</Badge>
                  </div>
                  <CardDescription className="font-mono text-xs">
                    {pillar.available && pillar.score !== null
                      ? `Percentile: ${pillar.score.toFixed(1)} / 100 (${pillar.metrics.length} metric${pillar.metrics.length === 1 ? '' : 's'})`
                      : 'Missing — never substituted with 0'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Progress
                    value={pScore}
                    tone={pillar.available ? 'blue' : 'navy'}
                    label={`${pillar.pillar} score ${pScore}`}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 rounded-[4px] border-2 border-poster-navy bg-poster-cream px-4 py-3 font-mono text-xs font-medium text-poster-navy shadow-poster-sm">
          <span>Coverage: {coveragePct}%</span>
          <span>Cohort: {artist.signal.cohort}</span>
          <span>
            Snapshot span:{' '}
            {artist.signal.comparableSnapshotSpanDays !== null
              ? `${artist.signal.comparableSnapshotSpanDays} days`
              : 'Single wave / <21 days'}
          </span>
          <span>As of: {artist.signal.asOf ? artist.signal.asOf.slice(0, 10) : 'N/A'}</span>
        </div>
      </section>

      {/* PAPER RECEIPTS & GAPS */}
      <section className="poster-grain bg-poster-paper px-5 py-7 sm:px-8">
        <h2 className="mb-4 font-display text-3xl uppercase leading-none poster-text-block sm:text-4xl">
          METRIC RECEIPTS
        </h2>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Metric</TableHead>
              <TableHead>Observed Value</TableHead>
              <TableHead>Observed Date</TableHead>
              <TableHead>Source &amp; Confidence</TableHead>
              <TableHead>What This Is Not</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {artist.metrics.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="font-mono text-xs text-poster-navy/70">
                  No publicly displayable metric snapshots recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              artist.metrics.map((metric) => (
                <TableRow key={metric.id}>
                  <TableCell>
                    <div className="font-bold">{metric.label}</div>
                    <div className="font-mono text-[11px] text-poster-navy/70">{metric.key}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {formatNumber(metric.value, metric.unit)} {metric.unit}
                    {metric.isEstimate && (
                      <div className="text-[10px] text-poster-navy/65">(rounded / estimate)</div>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {metric.observedAt.slice(0, 10)}
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-medium">{metric.source}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <Badge variant={metric.confidence === 'C' ? 'provisional' : 'verified'}>
                        Grade {metric.confidence}
                      </Badge>
                      {metric.confidence === 'C' && (
                        <Badge variant="provisional">Self-Reported</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-poster-navy/80">
                    {metric.whatItIsNot || metric.note || '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Card tone="cream" className="mt-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Data Gaps &amp; Artist Rights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="list-disc space-y-1.5 pl-5">
              {gaps.length === 0 ? (
                <li>All Launch Choice B coverage and history thresholds are currently met.</li>
              ) : (
                gaps.map((gap) => <li key={gap}>{gap}</li>)
              )}
            </ul>
            <p className="text-poster-navy/80">
              Are you this artist or manager? You have the right to submit corrections with
              evidence, export your records, or opt out of public ranking without penalty. See{' '}
              <Link
                href="/privacy"
                className="font-bold text-poster-blue underline decoration-2 underline-offset-4 hover:text-poster-vermilion"
              >
                NDPA Privacy &amp; Rights
              </Link>{' '}
              or{' '}
              <Link
                href="/apply"
                className="font-bold text-poster-blue underline decoration-2 underline-offset-4 hover:text-poster-vermilion"
              >
                claim this profile
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
