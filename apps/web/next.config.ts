import type { NextConfig } from 'next';

/**
 * Strict security headers per docs/BLUEPRINT.md §11.2 (OWASP ASVS 5.0 L1/L2 baseline).
 * Note: Zero inline style attributes or inline event handlers are used in UI components.
 * When adding third-party script integrations or nonce-based Next.js hydration in production,
 * migrate CSP generation to Next.js middleware with per-request cryptographic nonces.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  'upgrade-insecure-requests'
].join('; ');

const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload'
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  },
  { key: 'X-DNS-Prefetch-Control', value: 'off' }
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  webpack(config) {
    config.resolve.extensionAlias = {
      ...(config.resolve.extensionAlias ?? {}),
      '.js': ['.ts', '.tsx', '.js'],
      '.ts': ['.ts', '.tsx'],
      '.tsx': ['.tsx', '.ts']
    };
    return config;
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: SECURITY_HEADERS
      }
    ];
  }
};

export default nextConfig;
