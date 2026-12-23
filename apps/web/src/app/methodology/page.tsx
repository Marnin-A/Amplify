import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { UG_SIGNAL_MODEL_V1 } from '@/lib/signal-score';

export default function MethodologyPage() {
  return (
    <div className="flex flex-col">
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-blue px-5 py-7 sm:px-8 sm:py-9">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-poster-cream/90">
          MODEL GOVERNANCE &middot; {UG_SIGNAL_MODEL_V1.version}
        </p>
        <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] tracking-[0.02em] poster-text-hero sm:text-5xl">
          METHODOLOGY
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-poster-cream/95 sm:text-base">
          The UG Signal Score is a transparent 0&ndash;100 relative audience index within a declared
          Nigerian cohort. It is <strong>not</strong> a monetary valuation, investment rating, or
          prediction of revenue.
        </p>
      </section>

      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-cream px-5 py-7 sm:px-8">
        <h2 className="mb-4 font-display text-2xl uppercase poster-text-block sm:text-3xl">
          THREE SEPARATE NUMBERS
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card tone="mint">
            <CardHeader className="pb-2">
              <Badge variant="default" className="w-fit">Public Index</Badge>
              <CardTitle className="mt-1 text-lg">1. UG Signal Score</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed">
              Relative observed audience &amp; momentum index (0&ndash;100) within a cohort. Public
              only when data rights, 60% coverage, and 21-day snapshot rules are satisfied.
            </CardContent>
          </Card>

          <Card tone="paper">
            <CardHeader className="pb-2">
              <Badge variant="insufficient" className="w-fit">Private Only</Badge>
              <CardTitle className="mt-1 text-lg">2. UG Commercial View</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed">
              Private-by-default currency range based solely on verified royalty statements,
              rights contracts, and qualified reviewer sign-off. Never inferred from streams.
            </CardContent>
          </Card>

          <Card tone="pink">
            <CardHeader className="pb-2">
              <Badge variant="default" className="w-fit">Phase 4</Badge>
              <CardTitle className="mt-1 text-lg">3. Fan Level</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed">
              Non-financial in-app fan activity (post-DPIA). Money can never buy rank or influence
              an artist&apos;s Signal Score.
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-mint px-5 py-7 sm:px-8">
        <h2 className="mb-4 font-display text-2xl uppercase poster-text-block sm:text-3xl">
          FOUR WEIGHTED PILLARS
        </h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pillar</TableHead>
              <TableHead>Weight</TableHead>
              <TableHead>Inputs</TableHead>
              <TableHead>Guardrails</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-bold">Audience Depth</TableCell>
              <TableCell className="font-mono font-bold tabular-nums">35%</TableCell>
              <TableCell>
                Streaming listeners (Spotify for Artists / licensed), Boomplay plays, Audiomack
                plays, YouTube subscribers, followers.
              </TableCell>
              <TableCell className="text-xs text-poster-navy/80">
                Never sum listeners across artists or platforms; streaming weighted highest.
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-bold">Engagement Quality</TableCell>
              <TableCell className="font-mono font-bold tabular-nums">25%</TableCell>
              <TableCell>
                Follower-to-listener ratio, median Instagram engagement, median YouTube like rate,
                first-party save rate.
              </TableCell>
              <TableCell className="text-xs text-poster-navy/80">
                Median (not mean) with minimum denominator floors.
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-bold">Momentum</TableCell>
              <TableCell className="font-mono font-bold tabular-nums">25%</TableCell>
              <TableCell>Same-source 28&ndash;90 day change combining signed log delta + capped %.</TableCell>
              <TableCell className="text-xs text-poster-navy/80">
                Strictly requires &ge;2 comparable snapshots &ge;21 days apart from the same source.
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-bold">Discovery Breadth</TableCell>
              <TableCell className="font-mono font-bold tabular-nums">15%</TableCell>
              <TableCell>Verified active platforms, YouTube views, Shazam counts, playlist adds.</TableCell>
              <TableCell className="text-xs text-poster-navy/80">
                Platform count capped at 6; empty accounts excluded.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </section>

      <section className="poster-grain bg-poster-paper px-5 py-7 sm:px-8">
        <Card tone="cream">
          <CardHeader>
            <CardTitle className="text-xl">Normalisation &amp; Launch Choice B Rules</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed">
            <ol className="list-decimal space-y-2 pl-5">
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

            <div className="flex flex-wrap items-center gap-2 border-t-[1.5px] border-poster-navy/20 pt-4">
              <Badge variant="insufficient">Early 0&ndash;39</Badge>
              <Badge variant="default">Building 40&ndash;59</Badge>
              <Badge variant="synthetic">Breaking 60&ndash;74</Badge>
              <Badge variant="verified">Leading 75&ndash;89</Badge>
              <Badge variant="cobalt">Flagship 90&ndash;100</Badge>
            </div>

            <p className="text-xs text-poster-navy/80">
              Review active source rights in the{' '}
              <Link
                href="/data-sources"
                className="font-bold text-poster-blue underline decoration-2 underline-offset-4 hover:text-poster-vermilion"
              >
                Data Sources Register
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
