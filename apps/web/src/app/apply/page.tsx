import { ApplyForm } from '@/components/ApplyForm';
import { Card, CardContent } from '@/components/ui/card';

export default function ApplyPage() {
  return (
    <div className="flex flex-col">
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-blue px-5 py-7 sm:px-8 sm:py-9">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-poster-cream/90">
          ARTIST PORTAL &middot; PROFILE CLAIM &amp; INTAKE
        </p>
        <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] tracking-[0.02em] poster-text-hero sm:text-5xl">
          CLAIM PROFILE
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-poster-cream/95 sm:text-base">
          Submit your canonical platform links for human verification. Once approved, you can upload
          Spotify for Artists, YouTube Studio, Boomplay, or Audiomack dashboard exports to build
          dated, provenance-backed metric snapshots.
        </p>
      </section>

      <section className="poster-grain bg-poster-mint px-5 py-7 sm:px-8 sm:py-9">
        <Card tone="paper" className="mx-auto max-w-3xl">
          <CardContent className="p-6 sm:p-8">
            <ApplyForm />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
