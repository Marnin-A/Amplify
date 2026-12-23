import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { getDataSources } from '@/lib/data-service';

export const dynamic = 'force-dynamic';

export default async function DataSourcesPage() {
  const sources = await getDataSources();

  return (
    <div className="flex flex-col">
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-blue px-5 py-7 sm:px-8 sm:py-9">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-poster-cream/90">
          DATA RIGHTS GATE &middot; BLUEPRINT §5
        </p>
        <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] tracking-[0.02em] poster-text-hero sm:text-5xl">
          DATA SOURCES
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-poster-cream/95 sm:text-base">
          An API key is not permission to republish metrics or compute a public ranking. Every data
          adapter enforces explicit <code>publicDisplay</code> and <code>derivativeScore</code>{' '}
          rights gates before any observation can reach a public profile or score.
        </p>
      </section>

      <section className="poster-grain bg-poster-mint px-5 py-7 sm:px-8 sm:py-9">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Source</TableHead>
              <TableHead>Licence Status</TableHead>
              <TableHead>Grade</TableHead>
              <TableHead>Public Display</TableHead>
              <TableHead>Derivative Score</TableHead>
              <TableHead>Notes &amp; Limitations</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sources.map((src) => (
              <TableRow key={src.key}>
                <TableCell>
                  <div className="font-bold">{src.name}</div>
                  <div className="font-mono text-[11px] text-poster-navy/70">{src.key}</div>
                </TableCell>
                <TableCell className="font-mono text-xs">{src.licenceStatus}</TableCell>
                <TableCell>
                  <Badge variant="default">Grade {src.reliabilityTier}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={src.publicDisplayAllowed ? 'verified' : 'restricted'}>
                    {src.publicDisplayAllowed ? 'Allowed' : 'Restricted'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={src.derivativeScoreAllowed ? 'verified' : 'restricted'}>
                    {src.derivativeScoreAllowed ? 'Allowed' : 'Blocked'}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-poster-navy/85">{src.notes}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
