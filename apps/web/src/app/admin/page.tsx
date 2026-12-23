import { AdminConsole } from '@/components/AdminConsole';

export default function AdminPage() {
  return (
    <div className="flex flex-col">
      <section className="poster-grain border-b-[3px] border-poster-navy bg-poster-navy px-5 py-7 text-poster-cream sm:px-8 sm:py-9">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-poster-pink">
          OPERATIONS &middot; MFA-PROTECTED REVIEW CONSOLE
        </p>
        <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] tracking-[0.02em] poster-text-hero sm:text-5xl">
          ADMIN QUEUE
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-poster-cream/85 sm:text-base">
          Review incoming artist claims, verify account ownership, and record immutable
          provenance-backed metric snapshots. Every decision writes an append-only audit event.
        </p>
      </section>

      <section className="poster-grain bg-poster-cream px-5 py-7 sm:px-8 sm:py-9">
        <AdminConsole />
      </section>
    </div>
  );
}
