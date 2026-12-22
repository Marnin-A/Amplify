'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createApp, parseSpotifyArtist } = require('../src/server');

const ADMIN_TOKEN = 'test-admin-token-123';
const SPOTIFY_ID = '0123456789abcdefghijkl';
const SPOTIFY_ID_2 = 'zyxwvutsrqponmlkjihgfe';

let app;
let base;
let dataDir;
let applicationId;

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ugmarket-test-'));
  app = createApp({
    dataDir,
    adminToken: ADMIN_TOKEN,
    rateLimit: 1000
  });
  await new Promise((resolve, reject) => {
    app.server.once('error', reject);
    app.server.listen(0, '127.0.0.1', resolve);
  });
  const address = app.server.address();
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

function adminHeaders(extra = {}) {
  return {
    Authorization: `Bearer ${ADMIN_TOKEN}`,
    ...extra
  };
}

async function jsonRequest(pathname, options = {}) {
  const response = await fetch(`${base}${pathname}`, options);
  const data = await response.json().catch(() => null);
  return { response, data };
}

function applicationBody(overrides = {}) {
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
  assert.equal(parsed.id, SPOTIFY_ID);
  assert.equal(
    parsed.url,
    `https://open.spotify.com/artist/${SPOTIFY_ID}`
  );
  assert.equal(parseSpotifyArtist(`spotify:artist:${SPOTIFY_ID}`).id, SPOTIFY_ID);
  assert.equal(parseSpotifyArtist('https://example.com/artist/123'), null);
  assert.equal(parseSpotifyArtist('not a link'), null);
});

test('health check and seeded artist data', async () => {
  const health = await jsonRequest('/api/health');
  assert.equal(health.response.status, 200);
  assert.equal(health.data.ok, true);

  const list = await jsonRequest('/api/artists');
  assert.equal(list.response.status, 200);
  assert.equal(list.data.total, 8);
  assert.equal(list.data.artists[0].name, 'scottyolorin');
  assert.equal(
    list.data.artists.reduce((sum, artist) => sum + artist.monthlyListeners, 0),
    4253039
  );

  const stats = await jsonRequest('/api/stats');
  assert.equal(stats.response.status, 200);
  assert.equal(stats.data.artists, 8);
  assert.equal(stats.data.verifiedMonthlyListeners, 4253039);
  assert.equal(stats.data.latestMetricsDate, '2026-12-03');
});

test('invalid applications are rejected with field errors', async () => {
  const { response, data } = await jsonRequest('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(response.status, 422);
  assert.equal(data.error, 'Please check the highlighted fields.');
  assert.ok(data.fields.artistName);
  assert.ok(data.fields.email);
  assert.ok(data.fields.spotifyUrl);
  assert.ok(data.fields.consent);
});

test('admin endpoints require the token', async () => {
  const { response } = await jsonRequest('/api/admin/applications');
  assert.equal(response.status, 401);

  const wrong = await jsonRequest('/api/admin/applications', {
    headers: { Authorization: 'Bearer wrong-token' }
  });
  assert.equal(wrong.response.status, 401);
});

test('a valid application is stored as pending', async () => {
  const { response, data } = await jsonRequest('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(applicationBody())
  });
  assert.equal(response.status, 201);
  assert.equal(data.ok, true);
  assert.match(data.application.reference, /^UG-\d{5}$/);
  applicationId = data.application.id;

  const pending = await jsonRequest('/api/admin/applications?status=pending', {
    headers: adminHeaders()
  });
  assert.equal(pending.response.status, 200);
  assert.equal(pending.data.applications.length, 1);
  assert.equal(pending.data.applications[0].email, 'newartist@example.com');
  assert.equal(pending.data.applications[0].consent, true);
});

test('the same Spotify artist cannot apply twice while pending', async () => {
  const { response } = await jsonRequest('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      applicationBody({ email: 'second@example.com' })
    )
  });
  assert.equal(response.status, 409);
});

test('approving an application adds a self-reported artist', async () => {
  const { response, data } = await jsonRequest(
    `/api/admin/applications/${applicationId}/approve`,
    {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ note: 'Checked manually.' })
    }
  );
  assert.equal(response.status, 200);
  assert.equal(data.artist.slug, 'test-artist');
  assert.equal(data.artist.metricsSource, 'self-reported');
  assert.equal(data.application.status, 'approved');
  assert.equal(data.application.adminNote, 'Checked manually.');

  const list = await jsonRequest('/api/artists');
  assert.equal(list.data.total, 9);
  const listed = list.data.artists.find(
    (artist) => artist.slug === 'test-artist'
  );
  assert.ok(listed);
  assert.equal(listed.verified, false);
  assert.equal(listed.monthlyListeners, 12345);

  const stats = await jsonRequest('/api/stats');
  assert.equal(stats.data.artists, 9);
  assert.equal(stats.data.verifiedMonthlyListeners, 4253039);
  assert.equal(stats.data.totalMonthlyListeners, 4265384);
});

test('reviewing the same application twice is blocked', async () => {
  const { response } = await jsonRequest(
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
  const created = await jsonRequest('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      applicationBody({
        artistName: 'Second Artist',
        email: 'second@example.com',
        spotifyUrl: `https://open.spotify.com/artist/${SPOTIFY_ID_2}`
      })
    )
  });
  assert.equal(created.response.status, 201);

  const rejected = await jsonRequest(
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

  const stats = await jsonRequest('/api/admin/stats', {
    headers: adminHeaders()
  });
  assert.equal(stats.data.pending, 0);
  assert.equal(stats.data.approved, 1);
  assert.equal(stats.data.rejected, 1);
  assert.equal(stats.data.artists, 9);
});

test('the honeypot accepts bots without storing them', async () => {
  const { response } = await jsonRequest('/api/applications', {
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
  });
  assert.equal(response.status, 201);

  const stats = await jsonRequest('/api/admin/stats', {
    headers: adminHeaders()
  });
  assert.equal(stats.data.pending, 0);
});

test('static pages and security headers are served', async () => {
  const home = await fetch(`${base}/`);
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /UG MARKET/);
  assert.match(html, /href="\/apply"/);
  assert.match(html, /href="\/admin"/);
  assert.match(html, /src="\/assets\/terminal\.js"/);
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr/);
  const csp = home.headers.get('content-security-policy') || '';
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /img-src [^;]*https:\/\/api\.qrserver\.com/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');

  for (const [path, type] of [
    ['/assets/terminal.css', /text\/css/],
    ['/assets/terminal.js', /javascript/],
    ['/assets/terminal-boot.js', /javascript/],
    ['/assets/chart.umd.min.js', /javascript/],
    ['/assets/fonts.css', /text\/css/],
    ['/assets/fonts/inter-latin.woff2', /font\/woff2/],
    ['/assets/fonts/jetbrains-mono-latin.woff2', /font\/woff2/]
  ]) {
    const asset = await fetch(`${base}${path}`);
    assert.equal(asset.status, 200, path);
    assert.match(asset.headers.get('content-type') || '', type, path);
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

  const missing = await fetch(`${base}/assets/../server.js`);
  assert.equal(missing.status, 404);
});
