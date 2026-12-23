/**
 * Cookie session signing/verification, server-side RBAC, and mandatory admin MFA guard
 * per docs/BLUEPRINT.md §11.2 (OWASP ASVS 5.0 L1/L2).
 */

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export type UserRole = 'fan' | 'artist' | 'reviewer' | 'admin';

export interface SessionPayload {
  userId: string;
  role: UserRole;
  mfaVerified: boolean;
  issuedAt: number; // Unix seconds
  expiresAt: number; // Unix seconds
}

export const SESSION_COOKIE_NAME = 'ugm_session';
export const DEFAULT_SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days for fan/artist
export const ADMIN_SESSION_TTL_SECONDS = 4 * 60 * 60; // Short 4h lifetime for admin/reviewer

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET (>= 16 chars) must be configured in production.');
    }
    return 'local-dev-ephemeral-session-secret-do-not-use-in-prod';
  }
  return secret;
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

/**
 * Signs a session payload into a tamper-evident token suitable for an httpOnly cookie.
 */
export function createSessionToken(
  input: Omit<SessionPayload, 'issuedAt' | 'expiresAt'> & { ttlSeconds?: number }
): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const isPrivileged = input.role === 'admin' || input.role === 'reviewer';
  const defaultTtl = isPrivileged ? ADMIN_SESSION_TTL_SECONDS : DEFAULT_SESSION_TTL_SECONDS;
  const ttl = input.ttlSeconds ?? defaultTtl;

  const payload: SessionPayload = {
    userId: input.userId,
    role: input.role,
    mfaVerified: input.mfaVerified,
    issuedAt: nowSec,
    expiresAt: nowSec + ttl
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encoded, getSessionSecret());
  return `${encoded}.${signature}`;
}

/**
 * Verifies a signed session token with constant-time signature comparison and expiry enforcement.
 */
export function verifySessionToken(token: string | null | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  let expectedSig: string;
  try {
    expectedSig = signPayload(encoded, getSessionSecret());
  } catch {
    return null;
  }

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (
      !parsed ||
      typeof parsed.userId !== 'string' ||
      !['fan', 'artist', 'reviewer', 'admin'].includes(parsed.role) ||
      typeof parsed.mfaVerified !== 'boolean' ||
      typeof parsed.issuedAt !== 'number' ||
      typeof parsed.expiresAt !== 'number'
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.expiresAt <= nowSec) return null;

    // Enforce short admin/reviewer session window regardless of token claims
    if (
      (parsed.role === 'admin' || parsed.role === 'reviewer') &&
      nowSec - parsed.issuedAt > ADMIN_SESSION_TTL_SECONDS
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

/**
 * Builds secure Set-Cookie header value (httpOnly, SameSite=Lax, Secure in production).
 */
export function buildSessionCookieHeader(token: string, maxAgeSeconds: number): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`
  ];
  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function extractCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return pair.slice(idx + 1).trim();
    }
  }
  return null;
}

export function getSessionFromRequest(request: Request): SessionPayload | null {
  const token = extractCookieValue(request.headers.get('cookie'), SESSION_COOKIE_NAME);
  return verifySessionToken(token);
}

export interface AuthGuardFailure {
  ok: false;
  status: 401 | 403;
  code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'MFA_REQUIRED';
  message: string;
}

export interface AuthGuardSuccess {
  ok: true;
  session: SessionPayload;
}

export type AuthGuardResult = AuthGuardSuccess | AuthGuardFailure;

/**
 * Server-side deny-by-default RBAC check.
 */
export function requireRole(
  session: SessionPayload | null,
  allowedRoles: readonly UserRole[]
): AuthGuardResult {
  if (!session) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHENTICATED',
      message: 'Authentication required.'
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN',
      message: 'You do not have permission to perform this action.'
    };
  }
  return { ok: true, session };
}

/**
 * Enforces both admin/reviewer role AND verified TOTP MFA (BLUEPRINT.md §11.2).
 */
export function requireAdminMfa(session: SessionPayload | null): AuthGuardResult {
  const roleCheck = requireRole(session, ['admin', 'reviewer']);
  if (!roleCheck.ok) return roleCheck;

  if (!roleCheck.session.mfaVerified) {
    return {
      ok: false,
      status: 403,
      code: 'MFA_REQUIRED',
      message: 'TOTP MFA verification is mandatory for admin and reviewer actions.'
    };
  }

  return roleCheck;
}

/**
 * Object-level authorization guard for artist-scoped mutation endpoints (BLUEPRINT.md §11.2):
 * - `admin` / `reviewer`: MUST satisfy `requireAdminMfa(session)`.
 * - `artist`: MUST have a verified `(user_id, artist_id)` membership in `artist_members` (prevents IDOR).
 * - All other roles or missing sessions: denied by default.
 */
export async function requireArtistAccessOrAdminMfa(
  session: SessionPayload | null,
  artistId: string,
  checkMembership: (userId: string, artistId: string) => Promise<boolean>
): Promise<AuthGuardResult> {
  if (!session) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHENTICATED',
      message: 'Authentication required.'
    };
  }

  if (session.role === 'admin' || session.role === 'reviewer') {
    return requireAdminMfa(session);
  }

  if (session.role === 'artist') {
    const cleanArtistId = artistId.trim();
    if (!cleanArtistId) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN',
        message: 'Artist scope is required.'
      };
    }

    const isMember = await checkMembership(session.userId, cleanArtistId);
    if (!isMember) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN',
        message: 'You are not an authorized member for this artist profile.'
      };
    }

    return { ok: true, session };
  }

  return {
    ok: false,
    status: 403,
    code: 'FORBIDDEN',
    message: 'You do not have permission to perform this action.'
  };
}

/**
 * One-way salted hash of client IP address for audit_logs and consents (never stores raw IP).
 */
export function hashClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const rawIp = forwarded ? forwarded.split(',')[0]?.trim() ?? 'unknown' : 'unknown';
  const salt = process.env.IP_HASH_SALT?.trim() || 'ug-market-default-ip-salt';
  return createHash('sha256').update(`${salt}:${rawIp}`).digest('hex');
}

/**
 * Constant-time check for Vercel Cron / internal worker bearer secret.
 */
export function verifyCronSecret(request: Request): boolean {
  const configured = process.env.CRON_SECRET?.trim();
  if (!configured) return false;
  const header = request.headers.get('authorization')?.trim() ?? '';
  const expected = `Bearer ${configured}`;
  const a = Buffer.from(header, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
