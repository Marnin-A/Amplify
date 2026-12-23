import http, {
  type IncomingMessage,
  type OutgoingHttpHeaders,
  type Server,
  type ServerResponse
} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { DatabaseSync } from 'node:sqlite';

import {
  openDatabase,
  listArtists,
  getArtistBySlug,
  getArtistBySpotifyId,
  getPublicStats,
  findPendingApplicationBySpotifyId,
  createApplication,
  listApplications,
  applicationCounts,
  approveApplication,
  rejectApplication,
  type ApplicationInput,
  type ApplicationStatus,
  type Artist
} from './db.ts';

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(CURRENT_DIR, '..');
const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');
const MAX_BODY_BYTES = 64 * 1024;
const MAX_NOTE_LENGTH = 500;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface StaticRoute {
  file: string;
  type: string;
}

export interface HttpError extends Error {
  statusCode: number;
  fields?: Record<string, string>;
  headers?: OutgoingHttpHeaders;
}

export type TokenInfo =
  | { token: string; source: 'explicit' | 'env' }
  | { token: string; source: 'file' | 'generated'; path: string };

export interface SpotifyArtistRef {
  id: string;
  url: string;
}

export interface PublicArtist {
  id: number;
  slug: string;
  name: string;
  genre: string;
  location: string;
  spotifyId: string | null;
  spotifyUrl: string | null;
  imageUrl: string | null;
  monthlyListeners: number;
  followers: number;
  topTrack: string | null;
  topTrackStreams: number;
  dataSource: string;
  metricsSource: string;
  metricsDate: string | null;
  verified: boolean;
  isSynthetic: boolean;
}

export interface CreateAppOptions {
  dataDir?: string;
  adminToken?: string;
  rateLimit?: number;
}

export interface AppInstance {
  server: Server;
  db: DatabaseSync;
  dbPath: string;
  adminToken: string;
  tokenInfo: TokenInfo;
  dataDir: string;
  close: () => Promise<void>;
}

type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfter: number };

const STATIC_ROUTES = new Map<string, StaticRoute>([
  ['/', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/apply', { file: 'apply.html', type: 'text/html; charset=utf-8' }],
  ['/apply.html', { file: 'apply.html', type: 'text/html; charset=utf-8' }],
  ['/admin', { file: 'admin.html', type: 'text/html; charset=utf-8' }],
  ['/admin.html', { file: 'admin.html', type: 'text/html; charset=utf-8' }],
  ['/favicon.svg', { file: 'favicon.svg', type: 'image/svg+xml' }],
  ['/assets/styles.css', { file: 'assets/styles.css', type: 'text/css; charset=utf-8' }],
  ['/assets/apply.js', { file: 'assets/apply.js', type: 'text/javascript; charset=utf-8' }],
  ['/assets/admin.js', { file: 'assets/admin.js', type: 'text/javascript; charset=utf-8' }],
  ['/assets/terminal.css', { file: 'assets/terminal.css', type: 'text/css; charset=utf-8' }],
  ['/assets/terminal-boot.js', { file: 'assets/terminal-boot.js', type: 'text/javascript; charset=utf-8' }],
  ['/assets/terminal.js', { file: 'assets/terminal.js', type: 'text/javascript; charset=utf-8' }],
  ['/assets/chart.umd.min.js', { file: 'assets/chart.umd.min.js', type: 'text/javascript; charset=utf-8' }],
  ['/assets/fonts.css', { file: 'assets/fonts.css', type: 'text/css; charset=utf-8' }],
  ['/assets/fonts/inter-latin.woff2', { file: 'assets/fonts/inter-latin.woff2', type: 'font/woff2' }],
  ['/assets/fonts/jetbrains-mono-latin.woff2', { file: 'assets/fonts/jetbrains-mono-latin.woff2', type: 'font/woff2' }]
]);
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: https://api.qrserver.com; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

function nowIso(): string {
  return new Date().toISOString();
}

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const { code } = error as { code: unknown };
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function httpError(
  statusCode: number,
  message: string,
  fields?: Record<string, string>
): HttpError {
  const error = new Error(message) as HttpError;
  error.statusCode = statusCode;
  if (fields) error.fields = fields;
  return error;
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: unknown,
  extraHeaders?: OutgoingHttpHeaders
): void {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...(extraHeaders || {})
  });
  res.end(body);
}

function sendText(
  res: ServerResponse,
  statusCode: number,
  body: string,
  extraHeaders?: OutgoingHttpHeaders
): void {
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...(extraHeaders || {})
  });
  res.end(body);
}

function setSecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}

function resolveAdminToken(dataDir: string, explicitToken?: string): TokenInfo {
  if (explicitToken) {
    return { token: String(explicitToken), source: 'explicit' };
  }
  const envToken = (process.env.ADMIN_TOKEN || '').trim();
  if (envToken) {
    return { token: envToken, source: 'env' };
  }

  const tokenPath = path.join(dataDir, 'admin-token.txt');
  if (fs.existsSync(tokenPath)) {
    const saved = fs.readFileSync(tokenPath, 'utf8').trim();
    if (saved) return { token: saved, source: 'file', path: tokenPath };
  }

  const token = crypto.randomBytes(24).toString('hex');
  fs.writeFileSync(tokenPath, `${token}\n`, { mode: 0o600 });
  return { token, source: 'generated', path: tokenPath };
}

function isAuthorized(req: IncomingMessage, token: string): boolean {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match || !match[1]) return false;
  const provided = Buffer.from(match[1], 'utf8');
  const expected = Buffer.from(token, 'utf8');
  return (
    provided.length === expected.length &&
    crypto.timingSafeEqual(provided, expected)
  );
}

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseSpotifyArtist(input: unknown): SpotifyArtistRef | null {
  const value = clean(input);
  if (!value) return null;

  const uriMatch = /^spotify:artist:([A-Za-z0-9]{22})$/.exec(value);
  if (uriMatch && uriMatch[1]) {
    return {
      id: uriMatch[1],
      url: `https://open.spotify.com/artist/${uriMatch[1]}`
    };
  }

  if (/^[A-Za-z0-9]{22}$/.test(value)) {
    return {
      id: value,
      url: `https://open.spotify.com/artist/${value}`
    };
  }

  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (host !== 'open.spotify.com' && host !== 'play.spotify.com') return null;
    const parts = url.pathname.split('/').filter(Boolean);
    const artistIndex = parts.indexOf('artist');
    if (artistIndex === -1) return null;
    const id = parts[artistIndex + 1];
    if (!id || !/^[A-Za-z0-9]{22}$/.test(id)) return null;
    return { id, url: `https://open.spotify.com/artist/${id}` };
  } catch {
    return null;
  }
}

export function validateApplication(
  body: Record<string, unknown>
): ApplicationInput {
  const errors: Record<string, string> = {};
  const artistName = clean(body.artistName);
  const email = clean(body.email).toLowerCase();
  const phone = clean(body.phone);
  const city = clean(body.city);
  const genre = clean(body.genre);
  const socials = clean(body.socials);
  const bio = clean(body.bio);
  const spotify = parseSpotifyArtist(body.spotifyUrl);

  if (!artistName) errors.artistName = 'Enter the artist name.';
  else if (artistName.length < 2)
    errors.artistName = 'Artist name must be at least 2 characters.';
  else if (artistName.length > 80)
    errors.artistName = 'Artist name must be 80 characters or fewer.';

  if (!email) errors.email = 'Enter your email address.';
  else if (email.length > 120)
    errors.email = 'Email must be 120 characters or fewer.';
  else if (!EMAIL_RE.test(email))
    errors.email = 'Enter a valid email address.';

  if (!spotify)
    errors.spotifyUrl =
      'Paste a valid Spotify artist link, like open.spotify.com/artist/…';

  if (phone.length > 40)
    errors.phone = 'Phone must be 40 characters or fewer.';
  if (city.length > 80) errors.city = 'City must be 80 characters or fewer.';
  if (genre.length > 80)
    errors.genre = 'Genre must be 80 characters or fewer.';
  if (socials.length > 300)
    errors.socials = 'Socials must be 300 characters or fewer.';
  if (bio.length > 800) errors.bio = 'Bio must be 800 characters or fewer.';

  let monthlyListeners: number | null = null;
  const rawListeners = body.monthlyListeners;
  if (
    rawListeners !== undefined &&
    rawListeners !== null &&
    rawListeners !== ''
  ) {
    const parsed = Number(rawListeners);
    if (
      !Number.isInteger(parsed) ||
      parsed < 0 ||
      parsed > 1000000000
    ) {
      errors.monthlyListeners =
        'Enter a whole number of monthly listeners (0 or more).';
    } else {
      monthlyListeners = parsed;
    }
  }

  const consent =
    body.consent === true ||
    body.consent === 'true' ||
    body.consent === 1 ||
    body.consent === 'on';
  if (!consent)
    errors.consent =
      'Please confirm you are the artist or authorised to submit this application.';

  if (Object.keys(errors).length || !spotify) {
    throw httpError(422, 'Please check the highlighted fields.', errors);
  }

  return {
    artistName,
    email,
    phone,
    city,
    genre,
    spotifyUrl: spotify.url,
    spotifyId: spotify.id,
    monthlyListeners,
    socials,
    bio,
    consent
  };
}

function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let size = 0;
    let failed = false;
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer | string) => {
      if (failed) return;
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
      size += buf.length;
      if (size > MAX_BODY_BYTES) {
        failed = true;
        reject(httpError(413, 'The request is too large.'));
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (failed) return;
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        const parsed: unknown = JSON.parse(
          Buffer.concat(chunks).toString('utf8')
        );
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('not an object');
        }
        resolve(parsed as Record<string, unknown>);
      } catch {
        reject(httpError(400, 'Send the form as valid JSON.'));
      }
    });

    req.on('error', (error: Error) => {
      if (!failed) reject(error);
    });
  });
}

function publicArtist(artist: Artist): PublicArtist {
  const dataSource =
    artist.dataSource || artist.metricsSource || 'self-reported';
  const isSynthetic = dataSource === 'synthetic-demo';
  const verified =
    Boolean(artist.verified) &&
    !isSynthetic &&
    dataSource !== 'self-reported';
  return {
    id: artist.id,
    slug: artist.slug,
    name: artist.name,
    genre: artist.genre,
    location: artist.location,
    spotifyId: artist.spotifyId,
    spotifyUrl: artist.spotifyUrl,
    imageUrl: artist.imageUrl,
    monthlyListeners: artist.monthlyListeners,
    followers: artist.followers,
    topTrack: artist.topTrack,
    topTrackStreams: artist.topTrackStreams,
    dataSource,
    metricsSource: artist.metricsSource,
    metricsDate: artist.metricsDate,
    verified,
    isSynthetic
  };
}

function isApplicationStatus(value: string): value is ApplicationStatus {
  return value === 'pending' || value === 'approved' || value === 'rejected';
}

export function createApp(options: CreateAppOptions = {}): AppInstance {
  const dataDir =
    options.dataDir ||
    process.env.DATA_DIR ||
    path.join(PROJECT_ROOT, 'data');
  const { db, dbPath } = openDatabase(dataDir);
  const tokenInfo = resolveAdminToken(dataDir, options.adminToken);
  const adminToken = tokenInfo.token;

  const rateLimit = Number.isFinite(Number(options.rateLimit))
    ? Number(options.rateLimit)
    : Number(process.env.RATE_LIMIT_MAX || 12);
  const rateWindowMs = 60 * 60 * 1000;
  const rateHits = new Map<string, number[]>();

  function checkRateLimit(ip: string): RateLimitResult {
    if (rateLimit <= 0) return { allowed: true };
    const now = Date.now();
    const recent = (rateHits.get(ip) || []).filter(
      (timestamp) => now - timestamp < rateWindowMs
    );
    if (recent.length >= rateLimit) {
      const oldest = recent[0] ?? now;
      const retryAfter = Math.max(
        1,
        Math.ceil((rateWindowMs - (now - oldest)) / 1000)
      );
      rateHits.set(ip, recent);
      return { allowed: false, retryAfter };
    }
    recent.push(now);
    rateHits.set(ip, recent);

    if (rateHits.size > 5000) {
      for (const [key, timestamps] of rateHits) {
        if (!timestamps.some((timestamp) => now - timestamp < rateWindowMs)) {
          rateHits.delete(key);
        }
      }
    }
    return { allowed: true };
  }

  async function handleApi(
    req: IncomingMessage,
    res: ServerResponse,
    url: URL
  ): Promise<void> {
    const method = req.method || 'GET';
    const pathname = url.pathname.replace(/\/+$/, '') || '/api';
    const isRead = method === 'GET' || method === 'HEAD';

    if (pathname === '/api') {
      if (!isRead) return methodNotAllowed(res, ['GET']);
      return sendJson(res, 200, {
        name: 'UG Market API',
        version: '0.1.0',
        phase: 'artist intake and review (synthetic demo seed)',
        dataMode: 'synthetic-demo',
        endpoints: {
          health: 'GET /api/health',
          stats: 'GET /api/stats',
          artists: 'GET /api/artists',
          artist: 'GET /api/artists/:slug',
          apply: 'POST /api/applications',
          adminStats: 'GET /api/admin/stats',
          adminApplications: 'GET /api/admin/applications?status=pending',
          approve: 'POST /api/admin/applications/:id/approve',
          reject: 'POST /api/admin/applications/:id/reject'
        }
      });
    }

    if (pathname === '/api/health') {
      if (!isRead) return methodNotAllowed(res, ['GET']);
      return sendJson(
        res,
        200,
        { ok: true, service: 'ug-market-backend', time: nowIso() },
        { 'Access-Control-Allow-Origin': '*' }
      );
    }

    if (pathname === '/api/stats') {
      if (!isRead) return methodNotAllowed(res, ['GET']);
      const stats = getPublicStats(db);
      return sendJson(
        res,
        200,
        { ...stats, snapshotDate: stats.latestMetricsDate },
        { 'Access-Control-Allow-Origin': '*' }
      );
    }

    if (pathname === '/api/artists') {
      if (!isRead) return methodNotAllowed(res, ['GET']);
      const artists = listArtists(db).map(publicArtist);
      const dataMode = artists.every((a) => a.isSynthetic)
        ? 'synthetic-demo'
        : artists.some((a) => a.isSynthetic)
          ? 'synthetic-demo+intake'
          : 'live';
      return sendJson(
        res,
        200,
        { artists, total: artists.length, dataMode },
        { 'Access-Control-Allow-Origin': '*' }
      );
    }

    const artistMatch = /^\/api\/artists\/([^/]+)$/.exec(pathname);
    if (artistMatch && artistMatch[1]) {
      if (!isRead) return methodNotAllowed(res, ['GET']);
      let slug: string;
      try {
        slug = decodeURIComponent(artistMatch[1]);
      } catch {
        return sendJson(res, 400, { error: 'Invalid artist link.' });
      }
      const artist = getArtistBySlug(db, slug);
      if (!artist) return sendJson(res, 404, { error: 'Artist not found.' });
      return sendJson(
        res,
        200,
        { artist: publicArtist(artist) },
        { 'Access-Control-Allow-Origin': '*' }
      );
    }

    if (pathname === '/api/applications') {
      if (method !== 'POST') return methodNotAllowed(res, ['POST']);

      const ip = req.socket.remoteAddress || 'unknown';
      const limit = checkRateLimit(ip);
      if (!limit.allowed) {
        return sendJson(
          res,
          429,
          {
            error:
              'Too many applications from this device. Please try again later.'
          },
          { 'Retry-After': String(limit.retryAfter) }
        );
      }

      const body = await readJson(req);

      // Honeypot field: real people never see or fill this.
      if (clean(body.website)) {
        return sendJson(res, 201, {
          ok: true,
          application: {
            reference: 'UG-00000',
            status: 'pending',
            submittedAt: nowIso()
          }
        });
      }

      const data = validateApplication(body);

      if (getArtistBySpotifyId(db, data.spotifyId)) {
        return sendJson(res, 409, {
          error: 'This Spotify artist is already listed on UG Market.'
        });
      }
      if (findPendingApplicationBySpotifyId(db, data.spotifyId)) {
        return sendJson(res, 409, {
          error:
            'An application for this Spotify artist is already waiting for review.'
        });
      }

      const application = createApplication(db, data);
      return sendJson(res, 201, {
        ok: true,
        application: {
          id: application.id,
          reference: application.reference,
          status: application.status,
          submittedAt: application.createdAt
        }
      });
    }

    if (pathname.startsWith('/api/admin')) {
      if (!isAuthorized(req, adminToken)) {
        return sendJson(
          res,
          401,
          { error: 'Admin token required.' },
          { 'WWW-Authenticate': 'Bearer realm="ugmarket-admin"' }
        );
      }

      if (pathname === '/api/admin/stats') {
        if (!isRead) return methodNotAllowed(res, ['GET']);
        const counts = applicationCounts(db);
        const artists = listArtists(db).length;
        return sendJson(res, 200, { ...counts, artists });
      }

      if (pathname === '/api/admin/applications') {
        if (!isRead) return methodNotAllowed(res, ['GET']);
        const statusParam = url.searchParams.get('status') || '';
        let statusFilter: ApplicationStatus | null = null;
        if (statusParam) {
          if (!isApplicationStatus(statusParam)) {
            return sendJson(res, 400, {
              error: 'Status must be pending, approved or rejected.'
            });
          }
          statusFilter = statusParam;
        }
        const applications = listApplications(db, statusFilter);
        return sendJson(res, 200, {
          applications,
          counts: applicationCounts(db)
        });
      }

      const actionMatch =
        /^\/api\/admin\/applications\/(\d+)\/(approve|reject)$/.exec(
          pathname
        );
      if (actionMatch && actionMatch[1] && actionMatch[2]) {
        if (method !== 'POST') return methodNotAllowed(res, ['POST']);
        const id = Number(actionMatch[1]);
        const action = actionMatch[2];
        const body = await readJson(req);
        const note = clean(body.note);
        if (note.length > MAX_NOTE_LENGTH) {
          return sendJson(res, 422, {
            error: `Admin note must be ${MAX_NOTE_LENGTH} characters or fewer.`
          });
        }

        try {
          if (action === 'approve') {
            const result = approveApplication(db, id, note);
            return sendJson(res, 200, { ok: true, ...result });
          }
          const application = rejectApplication(db, id, note);
          return sendJson(res, 200, { ok: true, application });
        } catch (error: unknown) {
          const code = getErrorCode(error);
          const message =
            error instanceof Error ? error.message : 'Something went wrong.';
          if (code === 'not_found') {
            return sendJson(res, 404, { error: message });
          }
          if (code === 'already_reviewed' || code === 'already_listed') {
            return sendJson(res, 409, { error: message });
          }
          throw error;
        }
      }

      return sendJson(res, 404, { error: 'Admin endpoint not found.' });
    }

    return sendJson(res, 404, { error: 'API endpoint not found.' });
  }

  async function handleStatic(
    req: IncomingMessage,
    res: ServerResponse,
    pathname: string
  ): Promise<void> {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return methodNotAllowed(res, ['GET']);
    }
    const route = STATIC_ROUTES.get(pathname);
    if (!route) {
      return sendText(res, 404, 'Page not found.');
    }

    const filePath = path.join(PUBLIC_DIR, route.file);
    let body: Buffer;
    try {
      body = await fs.promises.readFile(filePath);
    } catch (error: unknown) {
      if (getErrorCode(error) === 'ENOENT') {
        return sendText(res, 404, 'Page not found.');
      }
      throw error;
    }

    const headers: OutgoingHttpHeaders = {
      'Content-Type': route.type,
      'Content-Length': body.length,
      'Cache-Control': 'no-store'
    };
    if (route.type.startsWith('text/html')) {
      headers['Content-Security-Policy'] = CSP;
    }
    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(body);
  }

  const server = http.createServer((req: IncomingMessage, res: ServerResponse) => {
    const startedAt = Date.now();
    const method = req.method || 'GET';
    const pathname = (req.url || '/').split('?')[0] ?? '/';
    res.on('finish', () => {
      console.log(
        `${method} ${pathname} ${res.statusCode} ${Date.now() - startedAt}ms`
      );
    });

    setSecurityHeaders(res);

    const handle = async (): Promise<void> => {
      const url = new URL(req.url || '/', 'http://localhost');
      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url);
      } else {
        await handleStatic(req, res, url.pathname);
      }
    };

    handle().catch((error: unknown) => {
      const candidate =
        typeof error === 'object' && error !== null
          ? (error as Partial<HttpError>)
          : {};
      const statusCode =
        typeof candidate.statusCode === 'number' &&
        Number.isInteger(candidate.statusCode) &&
        candidate.statusCode >= 400
          ? candidate.statusCode
          : 500;
      const message =
        error instanceof Error ? error.message : 'Something went wrong.';
      if (statusCode >= 500) console.error(error);
      if (res.headersSent) {
        res.end();
        return;
      }
      const pathOnly = (req.url || '').split('?')[0] ?? '';
      const isApi = pathOnly === '/api' || pathOnly.startsWith('/api/');
      if (isApi) {
        sendJson(
          res,
          statusCode,
          {
            error:
              statusCode >= 500
                ? 'Something went wrong on the server.'
                : message,
            ...(candidate.fields ? { fields: candidate.fields } : {})
          },
          candidate.headers
        );
      } else {
        sendText(
          res,
          statusCode,
          statusCode >= 500 ? 'Something went wrong.' : message
        );
      }
    });
  });

  server.requestTimeout = 20000;
  server.headersTimeout = 15000;

  function close(): Promise<void> {
    return new Promise<void>((resolve) => {
      const finish = (): void => {
        try {
          db.close();
        } catch {
          // already closed
        }
        resolve();
      };
      if (!server.listening) {
        finish();
        return;
      }
      server.close(() => finish());
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
    });
  }

  return {
    server,
    db,
    dbPath,
    adminToken,
    tokenInfo,
    dataDir,
    close
  };
}

function methodNotAllowed(res: ServerResponse, allowed: string[]): void {
  sendJson(
    res,
    405,
    { error: 'Method not allowed.' },
    { Allow: allowed.join(', ') }
  );
}

function openBrowser(url: string): void {
  if (process.platform !== 'win32') return;
  spawn('cmd', ['/c', 'start', '', url], {
    detached: true,
    stdio: 'ignore'
  }).unref();
}

export function start(): AppInstance {
  const port = Number(process.env.PORT || 3001);
  const host = process.env.HOST || '127.0.0.1';
  const app = createApp();

  app.server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `Port ${port} is already in use. The backend may already be running, or another app is using that port.`
      );
      console.error('Try opening http://127.0.0.1:3001 or set a different PORT.');
    } else {
      console.error(error);
    }
    process.exitCode = 1;
  });

  app.server.listen(port, host, () => {
    const address = app.server.address();
    const actualPort =
      address && typeof address === 'object' ? address.port : port;
    const displayHost = host === '0.0.0.0' ? '127.0.0.1' : host;
    const url = `http://${displayHost}:${actualPort}`;

    console.log('');
    console.log('  UG Market - Phase 0/1 backend (synthetic demo seed)');
    console.log(`  Local     ${url}`);
    console.log(`  Apply     ${url}/apply`);
    console.log(`  Admin     ${url}/admin`);
    console.log(`  Database  ${app.dbPath}`);
    const tokenInfo = app.tokenInfo;
    if (tokenInfo.source === 'env') {
      console.log('  Admin token  (from ADMIN_TOKEN)');
    } else if (tokenInfo.source === 'explicit') {
      console.log('  Admin token  (provided by the test harness)');
    } else {
      console.log(`  Admin token (keep private): ${app.adminToken}`);
      if ('path' in tokenInfo) {
        console.log(`  Token file: ${tokenInfo.path}`);
      }
    }
    console.log('');
    console.log('  Press Ctrl+C to stop.');
    console.log('');

    if (process.argv.includes('--open')) openBrowser(url);
  });

  let closing = false;
  const shutdown = (): void => {
    if (closing) return;
    closing = true;
    console.log('\nStopping UG Market backend...');
    app.close().then(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  return app;
}

const entryArg = process.argv[1];
if (entryArg && import.meta.url === pathToFileURL(path.resolve(entryArg)).href) {
  start();
}
