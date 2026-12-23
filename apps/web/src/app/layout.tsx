import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'UG MARKET — Nigerian Underground Music Signal Index',
  description:
    'Transparent, provenance-backed audience signal index for Nigerian underground artists. Never a valuation; every number carries a source, date, and confidence grade.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="nav">
          <div className="shell nav-inner">
            <Link href="/" className="brand">
              <span className="brand-mark" aria-hidden="true">
                <span className="brand-diamond" />
              </span>
              <span className="brand-name">
                UG <span className="brand-accent">MARKET</span>
              </span>
            </Link>

            <nav className="nav-links" aria-label="Primary navigation">
              <Link href="/" className="nav-link">
                Index
              </Link>
              <Link href="/methodology" className="nav-link">
                Methodology
              </Link>
              <Link href="/data-sources" className="nav-link">
                Data Sources
              </Link>
              <Link href="/privacy" className="nav-link">
                Privacy
              </Link>
              <Link href="/admin" className="nav-link">
                Admin
              </Link>
              <Link href="/apply" className="nav-link nav-link-primary">
                Claim Profile
              </Link>
            </nav>
          </div>
        </header>

        <main className="shell page">{children}</main>

        <footer className="footer">
          <div className="shell footer-inner">
            <div>
              <strong className="mono">UG MARKET</strong> &middot; Phase 2 Option A (Lean Launch).
              Public signals are observed audience indices, never financial valuations or
              investment advice.
            </div>
            <div className="badge-row">
              <Link href="/methodology" className="inline-link">
                Signal v1.0
              </Link>
              <Link href="/data-sources" className="inline-link">
                Rights Register
              </Link>
              <Link href="/privacy" className="inline-link">
                NDPA 2023 Notice
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
