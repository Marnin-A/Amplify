import type { Metadata } from 'next';
import { Archivo_Black, JetBrains_Mono, Pacifico, Space_Grotesk } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  CornerCassetteMark,
  CornerVinylBottlesMark,
  FooterWaveFishMark
} from '@/components/PosterMarks';
import { Button } from '@/components/ui/button';
import './globals.css';

const archivoBlack = Archivo_Black({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-display',
  display: 'swap'
});

const pacifico = Pacifico({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-script',
  display: 'swap'
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap'
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-mono',
  display: 'swap'
});

export const metadata: Metadata = {
  title: 'UG Market — Nigerian Underground Music Signal Index',
  description:
    'Transparent, provenance-backed audience signal index for Nigerian underground artists. Never a valuation; every number carries a source, date, and confidence grade.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${archivoBlack.variable} ${pacifico.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-poster-navy p-0 sm:p-3 md:p-5">
        <div className="mx-auto flex min-h-screen max-w-[1280px] flex-col border-0 border-poster-navy bg-poster-paper shadow-[0_0_0_3px_#17202E] sm:min-h-[calc(100vh-2.5rem)] sm:border-[3px]">
          {/* TOP POSTER MASTHEAD BAND */}
          <header className="grid grid-cols-[64px_1fr] border-b-[3px] border-poster-navy md:grid-cols-[88px_1fr_168px]">
            <Link
              href="/"
              aria-label="UG Market home"
              className="block border-r-[3px] border-poster-navy bg-poster-blue transition-opacity hover:opacity-90"
            >
              <CornerVinylBottlesMark />
            </Link>

            <div className="poster-grain flex flex-wrap items-center justify-between gap-3 bg-poster-mint px-4 py-3 sm:px-6">
              <Link
                href="/"
                className="font-display text-2xl uppercase tracking-[0.04em] text-poster-navy poster-text-brand sm:text-3xl"
              >
                UG MARKET
              </Link>

              <nav
                className="flex flex-wrap items-center gap-1.5 sm:gap-2"
                aria-label="Primary navigation"
              >
                <Button asChild variant="ghost" size="sm">
                  <Link href="/">Index</Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/methodology">Methodology</Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/data-sources">Sources</Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/privacy">Privacy</Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin">Admin</Link>
                </Button>
                <Button asChild variant="default" size="sm">
                  <Link href="/apply">Claim Profile</Link>
                </Button>
              </nav>
            </div>

            <div className="hidden border-l-[3px] border-poster-navy bg-poster-navy md:block">
              <CornerCassetteMark />
            </div>
          </header>

          {/* MIDDLE 3-COLUMN POSTER FRAME */}
          <div className="grid flex-1 grid-cols-1 lg:grid-cols-[54px_1fr_54px]">
            {/* Left Vertical Typography Rail (Navy + Vermilion) */}
            <aside
              aria-hidden="true"
              className="poster-grain hidden items-center justify-center border-r-[3px] border-poster-navy bg-poster-navy py-8 lg:flex"
            >
              <span className="poster-rail-vertical select-none font-display text-3xl uppercase leading-none text-poster-vermilion">
                NIGERIA
              </span>
            </aside>

            {/* Central Modular Content Canvas */}
            <main className="poster-grain min-w-0 bg-poster-paper">{children}</main>

            {/* Right Vertical Typography Rail (Vermilion + Pink) */}
            <aside
              aria-hidden="true"
              className="poster-grain hidden items-center justify-center border-l-[3px] border-poster-navy bg-poster-vermilion py-8 lg:flex"
            >
              <span className="poster-rail-vertical select-none font-display text-2xl uppercase leading-none text-poster-pink">
                UGMARKET
              </span>
            </aside>
          </div>

          {/* BOTTOM ANCHOR FOOTER BAND */}
          <footer className="grid grid-cols-1 border-t-[3px] border-poster-navy md:grid-cols-[220px_1fr]">
            <div className="hidden border-r-[3px] border-poster-navy bg-poster-navy md:block">
              <FooterWaveFishMark />
            </div>

            <div className="poster-grain flex flex-col justify-between gap-4 bg-poster-navy px-5 py-4 text-poster-cream sm:flex-row sm:items-center sm:px-7">
              <div>
                <div className="font-display text-3xl uppercase tracking-[0.08em] poster-text-footer sm:text-4xl">
                  UG MARKET
                </div>
                <p className="mt-1 max-w-xl font-mono text-[11px] leading-relaxed text-poster-cream/80">
                  Phase 2 Option A (Lean Launch) &middot; EU-pinned free-tier architecture. Public
                  signals are relative audience indices, never financial valuations or investment
                  advice.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.06em]">
                <Link
                  href="/methodology"
                  className="underline decoration-poster-pink decoration-2 underline-offset-4 hover:text-poster-pink"
                >
                  Signal v1.0
                </Link>
                <Link
                  href="/data-sources"
                  className="underline decoration-poster-mint decoration-2 underline-offset-4 hover:text-poster-mint"
                >
                  Rights Register
                </Link>
                <Link
                  href="/privacy"
                  className="underline decoration-poster-amber decoration-2 underline-offset-4 hover:text-poster-amber"
                >
                  NDPA 2023
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
