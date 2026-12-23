import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  createApp,
  parseSpotifyArtist,
  type AppInstance,
  type PublicArtist
} from '../src/server.ts';
import type {
  Application,
  ApplicationCounts,
  PublicStats
} from '../src/db.ts';

const ADMIN_TOKEN = 'test-admin-token-123';
const SPOTIFY_ID = '0123456789abcdefghijkl';
const SPOTIFY_ID_2 = 'zyxwvutsrqponmlkjihgfe';
const SYNTHETIC_TOTAL_LISTENERS = 1785400;
const EXPECTED_SYNTHETIC_ROSTER = [
  'KolaVibe',
  'Zuri Echo',
  'OluwaSynth',
  'Teniola Dusk',
  'Boma Static',
  'Nadia Alté',
  'Seyi Drift',
  'Dami Pulse'
];
const FORBIDDEN_REAL_CONTENT_RE =
  /scottyolorin|Egertton|Monochrome|Kobilou|Luwa\.Mp4|Zaylevelten|DaveTheOracle|WAVE\$TAR|3CyKLwlqtYmQxNt4cWflKx|4Hz1UttsadDCW4xA41XKoV|5CuyARGesDksvuWHiMQdX2|2DL38TZNK8x8hxvnxNkQB5|6CS6NjMmo93ligNiiZ97LZ|6eEW31SqGa8zKe3ibfTCdH|5KbCVC6DvprtEp30AA093z|35l6bXa97M4hhvQ3e058PZ|GLACIER GIRL|i\.scdn\.co|4253039|4,253,039|3 Dec 2026|2026-12-03/i;

interface HealthResponse {
  ok: boolean;
  service: string;
  time: string;
}

interface ArtistsResponse {
  artists: PublicArtist[];
  total: number;
  dataMode: string;
}

interface StatsResponse extends PublicStats {
  snapshotDate: string | null;
}

interface ErrorResponse {
  error: string;
  fields?: Record<string, string>;
}

interface ApplicationSubmitResponse {
  ok: boolean;
  application: {
    id?: number;
    reference: string;
    status: string;
    submittedAt: string;
  };
}

interface AdminApplicationsResponse {
  applications: Application[];
  counts: ApplicationCounts;
}

interface ApproveResponse {
  ok: boolean;
  application: Application;
  artist: PublicArtist;
}

interface RejectResponse {
  ok: boolean;
  application: Application;
}

interface AdminStatsResponse extends ApplicationCounts {
  artists: number;
}

let app: AppInstance | undefined;
let base = '';
let dataDir: string | undefined;
let applicationId: number | undefined;

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ugmarket-test-'));
  const created = createApp({
    dataDir,
    adminToken: ADMIN_TOKEN,
    rateLimit: 1000
  });
  app = created;
  await new Promise<void>((resolve, reject) => {
    created.server.once('error', reject);
    created.server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = created.server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind test server address.');
  }
  base = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (app) await app.close();
  if (dataDir) {
    fs.rmSync(dataDir, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100
    });
  }
});

function adminHeaders(
  extra: Record<string, string> = {}
): Record<string, string> {
  return {
    Authorization: `Bearer ${ADMIN_TOKEN}`,
    ...extra
  };
}

async function jsonRequest<T>(
  pathname: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  } = {}
): Promise<{ response: Response; data: T }> {
  const response = await fetch(`${base}${pathname}`, options);
  const data = (await response.json().catch(() => null)) as T;
  return { response, data };
}

function applicationBody(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    artistName: 'Test Artist',
    email: 'newartist@example.com',
    phone: '+234 800 000 0000',
    city: 'Lagos',
    genre: 'Afro-fusion',
    spotifyUrl: `https://open.spotify.com/artist/${SPOTIFY_ID}`,
    monthlyListeners: 12345,
    socials: '@testartist',
    bio: 'A test application for the review queue.',
    consent: true,
    ...overrides
  };
}

test('Spotify artist links are parsed strictly', () => {
  const parsed = parseSpotifyArtist(
    `https://open.spotify.com/intl-de/artist/${SPOTIFY_ID}?si=abc123`
  );
  assert.ok(parsed);
  assert.equal(parsed.id, SPOTIFY_ID);
  assert.equal(
    parsed.url,
    `https://open.spotify.com/artist/${SPOTIFY_ID}`
  );
  const uriParsed = parseSpotifyArtist(`spotify:artist:${SPOTIFY_ID}`);
  assert.ok(uriParsed);
  assert.equal(uriParsed.id, SPOTIFY_ID);
  assert.equal(parseSpotifyArtist('https://example.com/artist/123'), null);
  assert.equal(parseSpotifyArtist('not a link'), null);
});

test('health check and synthetic demo seeded artist data', async () => {
  const health = await jsonRequest<HealthResponse>('/api/health');
  assert.equal(health.response.status, 200);
  assert.equal(health.data.ok, true);

  const list = await jsonRequest<ArtistsResponse>('/api/artists');
  assert.equal(list.response.status, 200);
  assert.equal(list.data.total, 8);
  assert.equal(list.data.dataMode, 'synthetic-demo');
  assert.deepEqual(
    list.data.artists.map((artist) => artist.name),
    EXPECTED_SYNTHETIC_ROSTER
  );
  assert.equal(
    list.data.artists.reduce((sum, artist) => sum + artist.monthlyListeners, 0),
    SYNTHETIC_TOTAL_LISTENERS
  );

  for (const artist of list.data.artists) {
    assert.equal(artist.verified, false, `${artist.name} must not be verified`);
    assert.equal(artist.isSynthetic, true, `${artist.name} must be marked synthetic`);
    assert.equal(artist.dataSource, 'synthetic-demo');
    assert.equal(artist.metricsSource, 'synthetic-demo');
    assert.ok(artist.spotifyId, `${artist.name} must have a placeholder spotifyId`);
    assert.match(artist.spotifyId, /^0{21}[1-8]$/);
    assert.equal(artist.spotifyUrl, null);
    assert.equal(artist.imageUrl, null);
  }

  assert.doesNotMatch(JSON.stringify(list.data), FORBIDDEN_REAL_CONTENT_RE);

  const stats = await jsonRequest<StatsResponse>('/api/stats');
  assert.equal(stats.response.status, 200);
  assert.equal(stats.data.artists, 8);
  assert.equal(stats.data.verifiedArtists, 0);
  assert.equal(stats.data.syntheticArtists, 8);
  assert.equal(stats.data.selfReportedArtists, 0);
  assert.equal(stats.data.verifiedMonthlyListeners, 0);
  assert.equal(stats.data.syntheticMonthlyListeners, SYNTHETIC_TOTAL_LISTENERS);
  assert.equal(stats.data.totalMonthlyListeners, SYNTHETIC_TOTAL_LISTENERS);
  assert.equal(stats.data.latestMetricsDate, null);
  assert.equal(stats.data.snapshotDate, null);
  assert.equal(stats.data.dataMode, 'synthetic-demo');
});

test('invalid applications are rejected with field errors', async () => {
  const { response, data } = await jsonRequest<ErrorResponse>(
    '/api/applications',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    }
  );
  assert.equal(response.status, 422);
  assert.equal(data.error, 'Please check the highlighted fields.');
  assert.ok(data.fields);
  assert.ok(data.fields.artistName);
  assert.ok(data.fields.email);
  assert.ok(data.fields.spotifyUrl);
  assert.ok(data.fields.consent);
});

test('admin endpoints require the token', async () => {
  const { response } = await jsonRequest<ErrorResponse>(
    '/api/admin/applications'
  );
  assert.equal(response.status, 401);

  const wrong = await jsonRequest<ErrorResponse>('/api/admin/applications', {
    headers: { Authorization: 'Bearer wrong-token' }
  });
  assert.equal(wrong.response.status, 401);
});

test('a valid application is stored as pending', async () => {
  const { response, data } = await jsonRequest<ApplicationSubmitResponse>(
    '/api/applications',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(applicationBody())
    }
  );
  assert.equal(response.status, 201);
  assert.equal(data.ok, true);
  assert.match(data.application.reference, /^UG-\d{5}$/);
  assert.equal(typeof data.application.id, 'number');
  applicationId = data.application.id;

  const pending = await jsonRequest<AdminApplicationsResponse>(
    '/api/admin/applications?status=pending',
    {
      headers: adminHeaders()
    }
  );
  assert.equal(pending.response.status, 200);
  assert.equal(pending.data.applications.length, 1);
  const firstPending = pending.data.applications[0];
  assert.ok(firstPending);
  assert.equal(firstPending.email, 'newartist@example.com');
  assert.equal(firstPending.consent, true);
});

test('the same Spotify artist cannot apply twice while pending', async () => {
  const { response } = await jsonRequest<ErrorResponse>('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      applicationBody({ email: 'second@example.com' })
    )
  });
  assert.equal(response.status, 409);
});

test('approving an application adds a self-reported artist', async () => {
  assert.ok(applicationId !== undefined);
  const { response, data } = await jsonRequest<ApproveResponse>(
    `/api/admin/applications/${applicationId}/approve`,
    {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ note: 'Checked manually.' })
    }
  );
  assert.equal(response.status, 200);
  assert.equal(data.artist.slug, 'test-artist');
  assert.equal(data.artist.dataSource, 'self-reported');
  assert.equal(data.artist.metricsSource, 'self-reported');
  assert.equal(data.artist.verified, false);
  assert.equal(data.artist.isSynthetic, false);
  assert.equal(data.application.status, 'approved');
  assert.equal(data.application.adminNote, 'Checked manually.');

  const list = await jsonRequest<ArtistsResponse>('/api/artists');
  assert.equal(list.data.total, 9);
  assert.equal(list.data.dataMode, 'synthetic-demo+intake');
  const listed = list.data.artists.find(
    (artist) => artist.slug === 'test-artist'
  );
  assert.ok(listed);
  assert.equal(listed.verified, false);
  assert.equal(listed.isSynthetic, false);
  assert.equal(listed.dataSource, 'self-reported');
  assert.equal(listed.monthlyListeners, 12345);

  const stats = await jsonRequest<StatsResponse>('/api/stats');
  assert.equal(stats.data.artists, 9);
  assert.equal(stats.data.verifiedArtists, 0);
  assert.equal(stats.data.syntheticArtists, 8);
  assert.equal(stats.data.selfReportedArtists, 1);
  assert.equal(stats.data.verifiedMonthlyListeners, 0);
  assert.equal(stats.data.syntheticMonthlyListeners, SYNTHETIC_TOTAL_LISTENERS);
  assert.equal(stats.data.selfReportedMonthlyListeners, 12345);
  assert.equal(
    stats.data.totalMonthlyListeners,
    SYNTHETIC_TOTAL_LISTENERS + 12345
  );
  assert.equal(stats.data.latestMetricsDate, null);
});

test('reviewing the same application twice is blocked', async () => {
  assert.ok(applicationId !== undefined);
  const { response } = await jsonRequest<ErrorResponse>(
    `/api/admin/applications/${applicationId}/approve`,
    {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({})
    }
  );
  assert.equal(response.status, 409);
});

test('rejecting an application records the note', async () => {
  const created = await jsonRequest<ApplicationSubmitResponse>(
    '/api/applications',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        applicationBody({
          artistName: 'Second Artist',
          email: 'second@example.com',
          spotifyUrl: `https://open.spotify.com/artist/${SPOTIFY_ID_2}`
        })
      )
    }
  );
  assert.equal(created.response.status, 201);
  assert.equal(typeof created.data.application.id, 'number');

  const rejected = await jsonRequest<RejectResponse>(
    `/api/admin/applications/${created.data.application.id}/reject`,
    {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ note: 'Not enough activity yet.' })
    }
  );
  assert.equal(rejected.response.status, 200);
  assert.equal(rejected.data.application.status, 'rejected');
  assert.equal(rejected.data.application.adminNote, 'Not enough activity yet.');

  const stats = await jsonRequest<AdminStatsResponse>('/api/admin/stats', {
    headers: adminHeaders()
  });
  assert.equal(stats.data.pending, 0);
  assert.equal(stats.data.approved, 1);
  assert.equal(stats.data.rejected, 1);
  assert.equal(stats.data.artists, 9);
});

test('the honeypot accepts bots without storing them', async () => {
  const { response } = await jsonRequest<ApplicationSubmitResponse>(
    '/api/applications',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        applicationBody({
          artistName: 'Spam Bot',
          email: 'spam@example.com',
          spotifyUrl: `https://open.spotify.com/artist/${SPOTIFY_ID}`,
          website: 'https://spam.example.com'
        })
      )
    }
  );
  assert.equal(response.status, 201);

  const stats = await jsonRequest<AdminStatsResponse>('/api/admin/stats', {
    headers: adminHeaders()
  });
  assert.equal(stats.data.pending, 0);
});

test('static pages and security headers are served', async () => {
  const home = await fetch(`${base}/`);
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /UG MARKET/);
  assert.match(html, /SYNTHETIC DEMO DATA — UG Market/);
  assert.match(html, /href="\/apply"/);
  assert.match(html, /href="\/admin"/);
  assert.match(html, /src="\/assets\/terminal\.js"/);
  assert.doesNotMatch(
    html,
    /fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|Spotify verified|thefader\.com|musicmetricsvault/i
  );
  assert.doesNotMatch(html, FORBIDDEN_REAL_CONTENT_RE);
  assert.doesNotMatch(html, /style="/);
  assert.doesNotMatch(html, /\son[a-z]+="/);

  const csp = home.headers.get('content-security-policy') || '';
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /img-src [^;]*https:\/\/api\.qrserver\.com/);
  assert.doesNotMatch(csp, /i\.scdn\.co/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');

  const expectedAssets: ReadonlyArray<readonly [string, RegExp]> = [
    ['/assets/terminal.css', /text\/css/],
    ['/assets/terminal.js', /javascript/],
    ['/assets/terminal-boot.js', /javascript/],
    ['/assets/chart.umd.min.js', /javascript/],
    ['/assets/fonts.css', /text\/css/],
    ['/assets/fonts/inter-latin.woff2', /font\/woff2/],
    ['/assets/fonts/jetbrains-mono-latin.woff2', /font\/woff2/]
  ];

  for (const [assetPath, type] of expectedAssets) {
    const asset = await fetch(`${base}${assetPath}`);
    assert.equal(asset.status, 200, assetPath);
    assert.match(asset.headers.get('content-type') || '', type, assetPath);
    if (assetPath === '/assets/terminal.js') {
      const terminalJs = await asset.text();
      assert.match(terminalJs, /synthetic-demo/);
      assert.match(terminalJs, /KolaVibe/);
      assert.doesNotMatch(terminalJs, FORBIDDEN_REAL_CONTENT_RE);
      assert.doesNotMatch(terminalJs, /style="/);
      assert.doesNotMatch(terminalJs, /\son[a-z]+="/);
    }
  }

  const removed = await fetch(`${base}/assets/home.js`);
  assert.equal(removed.status, 404);

  const apply = await fetch(`${base}/apply`);
  assert.equal(apply.status, 200);
  assert.match(await apply.text(), /Spotify artist link/);

  const admin = await fetch(`${base}/admin`);
  assert.equal(admin.status, 200);
  assert.match(await admin.text(), /Review console/);

  const css = await fetch(`${base}/assets/styles.css`);
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type') || '', /text\/css/);

  const traversalTs = await fetch(`${base}/assets/../server.ts`);
  assert.equal(traversalTs.status, 404);

  const traversalJs = await fetch(`${base}/assets/../server.js`);
  assert.equal(traversalJs.status, 404);
});
