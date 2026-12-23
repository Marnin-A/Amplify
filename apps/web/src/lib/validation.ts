/**
 * Strict boundary validation, URL parsers, upload guardrails, and PII redaction.
 * Zero-dependency TypeScript so it runs natively on Node 22 and in Next.js bundles.
 */

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface ParsedSpotifyArtist {
  spotifyId: string;
  canonicalUrl: string;
}

export interface ParsedYouTubeChannel {
  channelId: string | null;
  handle: string | null;
  canonicalUrl: string;
}

export interface EvidenceMetadataInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
}

export interface ClaimSubmissionInput {
  artistName: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  genre?: string | null;
  spotifyUrl: string;
  youtubeUrl?: string | null;
  monthlyListeners?: number | null;
  bio?: string | null;
  consent: boolean;
  consentVersion?: string;
  website?: string | null; // honeypot
}

export interface ValidatedClaimSubmission {
  artistName: string;
  slug: string;
  email: string;
  phone: string | null;
  city: string | null;
  genre: string | null;
  spotifyId: string;
  spotifyUrl: string;
  youtubeChannel: ParsedYouTubeChannel | null;
  monthlyListeners: number | null;
  bio: string | null;
  consent: true;
  consentVersion: string;
}

export const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024; // 10 MB per BLUEPRINT.md §11.2
export const ALLOWED_EVIDENCE_MIME_TYPES = new Set<string>([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf'
]);

const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;
const SPOTIFY_ID_RE = /^[A-Za-z0-9]{22}$/;
const YOUTUBE_CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{22}$/;
const YOUTUBE_HANDLE_RE = /^@[A-Za-z0-9._-]{3,30}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Strips ASCII control characters and HTML tags; enforces max length.
 * Per BLUEPRINT.md §11.2, artist bios and fields must never accept raw HTML.
 */
export function sanitizePlainText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Generates a URL-safe lowercase slug from an artist name.
 */
export function slugifyArtistName(name: string): string {
  const base = sanitizePlainText(name, 120)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\$/g, 's')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
  return base || 'artist';
}

/**
 * Strictly parses a Spotify artist URL or URI (`https://open.spotify.com/artist/<22chars>`
 * or `spotify:artist:<22chars>`). Rejects non-artist paths, other hosts, and invalid IDs.
 */
export function parseSpotifyArtistUrl(raw: unknown): ParsedSpotifyArtist | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return null;

  const uriMatch = /^spotify:artist:([A-Za-z0-9]{22})$/.exec(trimmed);
  if (uriMatch && uriMatch[1]) {
    const spotifyId = uriMatch[1];
    return {
      spotifyId,
      canonicalUrl: `https://open.spotify.com/artist/${spotifyId}`
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  if (host !== 'open.spotify.com' && host !== 'play.spotify.com') {
    return null;
  }

  // Allow optional locale prefix like /intl-en/artist/<id>
  const segments = parsed.pathname.split('/').filter(Boolean);
  const artistIndex = segments.indexOf('artist');
  if (artistIndex === -1) return null;
  if (artistIndex > 1) return null;
  if (artistIndex === 1 && !/^intl-[a-z]{2}(?:-[a-z]{2})?$/i.test(segments[0] ?? '')) {
    return null;
  }

  const candidateId = segments[artistIndex + 1];
  if (!candidateId || !SPOTIFY_ID_RE.test(candidateId)) return null;
  if (segments.length > artistIndex + 2) return null;

  return {
    spotifyId: candidateId,
    canonicalUrl: `https://open.spotify.com/artist/${candidateId}`
  };
}

/**
 * Strictly parses a YouTube channel URL (`https://www.youtube.com/channel/UC...` or
 * `https://www.youtube.com/@handle`). Rejects video/playlist URLs and non-YouTube domains.
 */
export function parseYouTubeChannelUrl(raw: unknown): ParsedYouTubeChannel | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return null;

  if (YOUTUBE_CHANNEL_ID_RE.test(trimmed)) {
    return {
      channelId: trimmed,
      handle: null,
      canonicalUrl: `https://www.youtube.com/channel/${trimmed}`
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  if (host !== 'youtube.com' && host !== 'www.youtube.com' && host !== 'm.youtube.com') {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length === 2 && segments[0] === 'channel' && YOUTUBE_CHANNEL_ID_RE.test(segments[1] ?? '')) {
    const channelId = segments[1]!;
    return {
      channelId,
      handle: null,
      canonicalUrl: `https://www.youtube.com/channel/${channelId}`
    };
  }

  if (segments.length === 1 && YOUTUBE_HANDLE_RE.test(segments[0] ?? '')) {
    const handle = segments[0]!;
    return {
      channelId: null,
      handle,
      canonicalUrl: `https://www.youtube.com/${handle}`
    };
  }

  return null;
}

/**
 * Validates evidence upload metadata before issuing a presigned R2/S3 URL.
 * Enforces 10 MB cap, strict image/PDF allowlist (explicitly blocking SVG), and SHA-256 hex checksum.
 */
export function validateEvidenceMetadata(
  input: EvidenceMetadataInput
): { ok: true } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const cleanName = sanitizePlainText(input.fileName, 180);

  if (!cleanName || cleanName.includes('..') || cleanName.includes('/') || cleanName.includes('\\')) {
    issues.push({ field: 'fileName', message: 'Invalid file name.' });
  }

  const normalizedMime = typeof input.mimeType === 'string' ? input.mimeType.trim().toLowerCase() : '';
  if (normalizedMime === 'image/svg+xml' || cleanName.toLowerCase().endsWith('.svg')) {
    issues.push({
      field: 'mimeType',
      message: 'SVG uploads are prohibited for security reasons.'
    });
  } else if (!ALLOWED_EVIDENCE_MIME_TYPES.has(normalizedMime)) {
    issues.push({
      field: 'mimeType',
      message: 'Allowed evidence file types are PNG, JPEG, WebP, and PDF only.'
    });
  }

  if (!Number.isInteger(input.sizeBytes) || input.sizeBytes <= 0) {
    issues.push({ field: 'sizeBytes', message: 'File size must be a positive integer.' });
  } else if (input.sizeBytes > MAX_EVIDENCE_BYTES) {
    issues.push({
      field: 'sizeBytes',
      message: `File exceeds the ${MAX_EVIDENCE_BYTES / (1024 * 1024)} MB maximum upload limit.`
    });
  }

  if (typeof input.checksum !== 'string' || !SHA256_HEX_RE.test(input.checksum.trim())) {
    issues.push({
      field: 'checksum',
      message: 'A valid 64-character SHA-256 hex checksum is required.'
    });
  }

  return issues.length === 0 ? { ok: true } : { ok: false, issues };
}

/**
 * Validates artist claim / intake submission payloads.
 */
export function validateClaimSubmission(
  input: Partial<ClaimSubmissionInput>
): { ok: true; data: ValidatedClaimSubmission } | { ok: false; issues: ValidationIssue[]; isHoneypot?: boolean } {
  if (typeof input.website === 'string' && input.website.trim().length > 0) {
    return {
      ok: false,
      isHoneypot: true,
      issues: [{ field: 'website', message: 'Automated submission rejected.' }]
    };
  }

  const issues: ValidationIssue[] = [];
  const artistName = sanitizePlainText(input.artistName, 80);
  if (artistName.length < 2) {
    issues.push({ field: 'artistName', message: 'Artist name must be at least 2 characters.' });
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email) || email.length > 254) {
    issues.push({ field: 'email', message: 'A valid contact email address is required.' });
  }

  const spotify = parseSpotifyArtistUrl(input.spotifyUrl);
  if (!spotify) {
    issues.push({
      field: 'spotifyUrl',
      message: 'Provide a valid Spotify artist URL (https://open.spotify.com/artist/<id>).'
    });
  }

  let youtubeChannel: ParsedYouTubeChannel | null = null;
  if (typeof input.youtubeUrl === 'string' && input.youtubeUrl.trim().length > 0) {
    youtubeChannel = parseYouTubeChannelUrl(input.youtubeUrl);
    if (!youtubeChannel) {
      issues.push({
        field: 'youtubeUrl',
        message: 'Provide a valid YouTube channel URL (youtube.com/channel/UC... or youtube.com/@handle).'
      });
    }
  }

  let monthlyListeners: number | null = null;
  if (input.monthlyListeners !== undefined && input.monthlyListeners !== null) {
    const num = Number(input.monthlyListeners);
    if (!Number.isInteger(num) || num < 0 || num > 500_000_000) {
      issues.push({
        field: 'monthlyListeners',
        message: 'Monthly listeners must be a non-negative integer.'
      });
    } else {
      monthlyListeners = num;
    }
  }

  if (input.consent !== true) {
    issues.push({
      field: 'consent',
      message: 'Explicit NDPA privacy consent is required before submitting.'
    });
  }

  const phoneRaw = sanitizePlainText(input.phone ?? '', 32);
  if (phoneRaw && !/^[+\d()\s-]{7,24}$/.test(phoneRaw)) {
    issues.push({ field: 'phone', message: 'Phone number format is invalid.' });
  }

  if (issues.length > 0 || !spotify) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    data: {
      artistName,
      slug: slugifyArtistName(artistName),
      email,
      phone: phoneRaw || null,
      city: sanitizePlainText(input.city ?? '', 80) || null,
      genre: sanitizePlainText(input.genre ?? '', 120) || null,
      spotifyId: spotify.spotifyId,
      spotifyUrl: spotify.canonicalUrl,
      youtubeChannel,
      monthlyListeners,
      bio: sanitizePlainText(input.bio ?? '', 800) || null,
      consent: true,
      consentVersion: sanitizePlainText(input.consentVersion ?? 'ndpa-2026-v1', 40) || 'ndpa-2026-v1'
    }
  };
}

const SENSITIVE_KEYS = new Set<string>([
  'email',
  'phone',
  'phonenumber',
  'phone_number',
  'authorization',
  'cookie',
  'set-cookie',
  'token',
  'access_token',
  'refresh_token',
  'secret',
  'password',
  'totp',
  'otp',
  'ip',
  'ip_address',
  'x-forwarded-for',
  'api_key',
  'apikey'
]);

const EMAIL_IN_TEXT_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const BEARER_IN_TEXT_RE = /\b(Bearer|Basic)\s+[A-Za-z0-9\-._~+/]+=*/gi;
// Matches Nigerian (+234 / 070 / 080 / 081 / 090 / 091) and E.164 international phone numbers
const PHONE_IN_TEXT_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}\b/g;

function redactString(value: string): string {
  return value
    .replace(EMAIL_IN_TEXT_RE, '[REDACTED_EMAIL]')
    .replace(BEARER_IN_TEXT_RE, '$1 [REDACTED_TOKEN]')
    .replace(PHONE_IN_TEXT_RE, (match) => {
      const digits = match.replace(/\D/g, '');
      // Avoid redacting short numbers or ISO dates like 2026-12-23
      if (digits.length < 10 || /^\d{4}-\d{2}-\d{2}$/.test(match.trim())) {
        return match;
      }
      return '[REDACTED_PHONE]';
    });
}

/**
 * Recursively redacts PII (emails, phone numbers, credentials, sensitive headers/keys)
 * so structured application logs never leak personal data (BLUEPRINT.md §8.1 & §11.2).
 */
export function redactPii<T>(value: T, seen = new WeakSet<object>()): T {
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    return redactString(value) as unknown as T;
  }

  if (typeof value !== 'object') {
    return value;
  }

  if (value instanceof Date) {
    return value;
  }

  if (seen.has(value as object)) {
    return '[CIRCULAR]' as unknown as T;
  }
  seen.add(value as object);

  if (Array.isArray(value)) {
    return value.map((item) => redactPii(item, seen)) as unknown as T;
  }

  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    const lowered = key.toLowerCase();
    if (
      SENSITIVE_KEYS.has(lowered) ||
      lowered.includes('secret') ||
      lowered.includes('password') ||
      lowered.includes('token') ||
      lowered.includes('email') ||
      lowered.includes('phone')
    ) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redactPii(val, seen);
    }
  }
  return out as T;
}

export interface StructuredLogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  event: string;
  requestId: string | null;
  data: Record<string, unknown>;
}

export function createStructuredLog(
  level: 'info' | 'warn' | 'error',
  event: string,
  data: Record<string, unknown> = {},
  requestId: string | null = null
): StructuredLogEntry {
  return {
    timestamp: new Date().toISOString(),
    level,
    event: sanitizePlainText(event, 120),
    requestId,
    data: redactPii(data)
  };
}
