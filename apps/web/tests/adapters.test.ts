import assert from 'node:assert/strict';
import test from 'node:test';
import { LicensedProviderAdapter } from '../src/lib/adapters/licensed-provider.ts';
import { ManualEvidenceAdapter } from '../src/lib/adapters/manual-evidence.ts';
import { RightsGateError, type RawObservation } from '../src/lib/adapters/types.ts';
import { YouTubeAdapter } from '../src/lib/adapters/youtube.ts';
import {
  createSessionToken,
  requireAdminMfa,
  requireArtistAccessOrAdminMfa,
  verifySessionToken
} from '../src/lib/auth.ts';
import {
  createStructuredLog,
  parseSpotifyArtistUrl,
  parseYouTubeChannelUrl,
  redactPii,
  sanitizePlainText,
  validateClaimSubmission,
  validateEvidenceMetadata
} from '../src/lib/validation.ts';

const VALID_SHA256 = 'a'.repeat(64);

test('ManualEvidenceAdapter validates and normalises Grade C and Grade A evidence', async () => {
  const adapter = new ManualEvidenceAdapter();
  const observations = await adapter.fetch({
    artistId: 'artist-1',
    platform: 'spotify',
    externalId: 'SYNTH00000000000000001',
    evidencePayload: {
      metricKey: 'spotify_monthly_listeners',
      value: 48_200,
      unit: 'listeners',
      observedAt: '2026-12-18T12:00:00.000Z',
      confidence: 'C',
      evidenceChecksum: VALID_SHA256,
      reviewedBy: 'reviewer-uuid-1',
      artistConsentRecorded: true
    }
  });

  assert.equal(observations.length, 1);
  const validation = adapter.validate(observations[0]!);
  assert.equal(validation.valid, true);

  const snapshot = adapter.normalise(observations[0]!);
  assert.equal(snapshot.confidence, 'C');
  assert.equal(snapshot.method, 'manual_evidence');
  assert.equal(snapshot.publicDisplay, 'allowed');
  assert.equal(snapshot.value, 48_200);

  // Without artist consent, publicDisplay MUST drop to restricted
  const noConsentObs: RawObservation = {
    ...observations[0]!,
    metadata: {
      ...observations[0]!.metadata,
      artistConsentRecorded: false
    }
  };
  const restrictedSnap = adapter.normalise(noConsentObs);
  assert.equal(restrictedSnap.publicDisplay, 'restricted');
  assert.equal(restrictedSnap.derivativeScoreAllowed, false);

  // Grade A audited statement
  const gradeAObs: RawObservation = { ...observations[0]!, confidence: 'A' };
  const gradeASnap = adapter.normalise(gradeAObs);
  assert.equal(gradeASnap.confidence, 'A');
  assert.equal(gradeASnap.method, 'statement');

  // Rejects Grade D, missing checksum, negative value, and future timestamp
  const badObs: RawObservation = {
    ...observations[0]!,
    confidence: 'D',
    value: -5,
    observedAt: '2099-01-01T00:00:00.000Z',
    metadata: { reviewedBy: '', evidenceChecksum: 'not-a-sha256' }
  };
  const badCheck = adapter.validate(badObs);
  assert.equal(badCheck.valid, false);
  assert.ok(badCheck.errors.length >= 4);
  assert.throws(() => adapter.normalise(badObs));
});

test('LicensedProviderAdapter hard rights gate cannot be bypassed', () => {
  const defaultAdapter = new LicensedProviderAdapter({ provider: 'chartmetric' });
  assert.equal(defaultAdapter.rights.publicDisplay, false);
  assert.equal(defaultAdapter.rights.derivativeScore, false);
  assert.equal(defaultAdapter.rights.storageDays, 0);
  assert.equal(Object.isFrozen(defaultAdapter.rights), true);
  assert.equal(Object.isFrozen(defaultAdapter), true);

  // Attempting to enable publicDisplay WITHOUT a written licenceReference MUST stay false
  const noLicenceAdapter = new LicensedProviderAdapter({
    provider: 'soundcharts',
    publicDisplay: true,
    derivativeScore: true,
    licenceReference: '   '
  });
  assert.equal(noLicenceAdapter.rights.publicDisplay, false);
  assert.equal(noLicenceAdapter.rights.derivativeScore, false);

  // Spoofed raw observation payload cannot override rights gate
  const rawObs: RawObservation = {
    artistId: 'artist-1',
    platform: 'spotify',
    externalId: 'SYNTH00000000000000001',
    metricKey: 'spotify_monthly_listeners',
    value: 120_000,
    unit: 'listeners',
    observedAt: '2026-12-18T12:00:00.000Z',
    rawPayloadRef: 's3://bucket/raw.json',
    metadata: { publicDisplay: 'allowed', derivativeScoreAllowed: true }
  };

  const restrictedSnap = noLicenceAdapter.normalise(rawObs);
  assert.equal(restrictedSnap.publicDisplay, 'restricted');
  assert.equal(restrictedSnap.derivativeScoreAllowed, false);
  assert.equal(restrictedSnap.rawPayloadRef, null); // storageDays === 0 strips raw ref

  // Hard runtime refusal on public output and derivative scoring
  assert.throws(
    () => noLicenceAdapter.toPublicMetric(restrictedSnap),
    (err: unknown) => err instanceof RightsGateError && err.code === 'PUBLIC_DISPLAY_RESTRICTED'
  );
  assert.throws(
    () => noLicenceAdapter.assertDerivativeScoreAllowed(restrictedSnap),
    (err: unknown) => err instanceof RightsGateError && err.code === 'DERIVATIVE_SCORE_RESTRICTED'
  );

  // Even with publicDisplay licensed, derivativeScore remains blocked unless explicitly licensed too
  const displayOnlyAdapter = new LicensedProviderAdapter({
    provider: 'viberate',
    licenceReference: 'VIB-2027-DISPLAY-001',
    publicDisplay: true,
    derivativeScore: false,
    storageDays: 7
  });
  const displaySnap = displayOnlyAdapter.normalise(rawObs);
  assert.equal(displaySnap.publicDisplay, 'allowed');
  assert.equal(displaySnap.derivativeScoreAllowed, false);
  assert.equal(displaySnap.rawPayloadRef, 's3://bucket/raw.json');
  assert.equal(displayOnlyAdapter.toPublicMetric(displaySnap).publicDisplay, 'allowed');
  assert.throws(
    () => displayOnlyAdapter.assertDerivativeScoreAllowed(displaySnap),
    (err: unknown) => err instanceof RightsGateError && err.code === 'DERIVATIVE_SCORE_RESTRICTED'
  );

  // Full written licence grants both cleanly
  const fullyLicensed = new LicensedProviderAdapter({
    provider: 'chartmetric',
    licenceReference: 'CM-2027-FULL-042',
    publicDisplay: true,
    derivativeScore: true,
    storageDays: 30
  });
  const fullSnap = fullyLicensed.normalise(rawObs);
  assert.equal(Object.isFrozen(restrictedSnap), true);
  assert.equal(Object.isFrozen(fullSnap), true);
  assert.throws(() => {
    (restrictedSnap as unknown as { publicDisplay: string }).publicDisplay = 'allowed';
  }, TypeError);

  const publicMetric = fullyLicensed.toPublicMetric(fullSnap);
  assert.equal(Object.isFrozen(publicMetric), true);
  assert.equal(publicMetric.value, 120_000);
  assert.doesNotThrow(() => fullyLicensed.assertDerivativeScoreAllowed(fullSnap));

  // Cross-provider smuggling MUST be blocked even when target adapter is fully licensed
  assert.throws(
    () => fullyLicensed.toPublicMetric(restrictedSnap),
    (err: unknown) => err instanceof RightsGateError && err.code === 'PUBLIC_DISPLAY_RESTRICTED'
  );
  assert.throws(
    () => fullyLicensed.assertDerivativeScoreAllowed(restrictedSnap),
    (err: unknown) => err instanceof RightsGateError && err.code === 'DERIVATIVE_SCORE_RESTRICTED'
  );
  assert.throws(
    () => fullyLicensed.toPublicMetric(displaySnap),
    (err: unknown) => err instanceof RightsGateError && err.code === 'PUBLIC_DISPLAY_RESTRICTED'
  );
  assert.throws(
    () => fullyLicensed.assertDerivativeScoreAllowed(displaySnap),
    (err: unknown) => err instanceof RightsGateError && err.code === 'DERIVATIVE_SCORE_RESTRICTED'
  );
});

test('YouTubeAdapter normalises channel stats, discloses subscriber rounding, and omits hidden counts instead of emitting 0', async () => {
  const mockResponse = {
    items: [
      {
        id: 'UC1234567890123456789012',
        snippet: { title: 'Synthetic Channel' },
        statistics: {
          subscriberCount: '14200',
          viewCount: '985430',
          hiddenSubscriberCount: false
        }
      }
    ]
  };

  const adapter = new YouTubeAdapter({
    apiKey: 'test-youtube-key',
    fetcher: (async () =>
      new Response(JSON.stringify(mockResponse), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })) as typeof fetch
  });

  const obs = await adapter.fetch({
    artistId: 'artist-yt-1',
    platform: 'youtube',
    externalId: 'UC1234567890123456789012'
  });

  assert.equal(obs.length, 2);
  const subs = adapter.normalise(obs.find((o) => o.metricKey === 'youtube_subscribers')!);
  const views = adapter.normalise(obs.find((o) => o.metricKey === 'youtube_views')!);

  assert.equal(subs.value, 14_200);
  assert.equal(subs.confidence, 'B');
  assert.equal(subs.isEstimate, true); // 3-sig-fig rounding disclosed
  assert.equal(views.value, 985_430);
  assert.equal(views.isEstimate, false);

  // Hidden subscriber count MUST be omitted rather than substituted with 0
  const hiddenObs = adapter.extractObservationsFromChannel('artist-yt-2', {
    id: 'UC1234567890123456789012',
    statistics: {
      subscriberCount: '0',
      viewCount: '12500',
      hiddenSubscriberCount: true
    }
  });
  assert.equal(hiddenObs.length, 1);
  assert.equal(hiddenObs[0]!.metricKey, 'youtube_views');
});

test('validation.ts parses Spotify/YouTube URLs, validates evidence uploads, and redacts PII', () => {
  // Spotify parser
  const validSpotify = parseSpotifyArtistUrl(
    'https://open.spotify.com/artist/1234567890abcdefghijkl?si=xyz'
  );
  assert.deepEqual(validSpotify, {
    spotifyId: '1234567890abcdefghijkl',
    canonicalUrl: 'https://open.spotify.com/artist/1234567890abcdefghijkl'
  });
  assert.equal(
    parseSpotifyArtistUrl('https://open.spotify.com/intl-en/artist/1234567890abcdefghijkl')
      ?.spotifyId,
    '1234567890abcdefghijkl'
  );
  assert.equal(
    parseSpotifyArtistUrl('spotify:artist:1234567890abcdefghijkl')?.spotifyId,
    '1234567890abcdefghijkl'
  );
  assert.equal(parseSpotifyArtistUrl('https://open.spotify.com/track/1234567890abcdefghijkl'), null);
  assert.equal(parseSpotifyArtistUrl('https://evil.example/artist/1234567890abcdefghijkl'), null);
  assert.equal(parseSpotifyArtistUrl('javascript:alert(1)'), null);

  // YouTube parser
  assert.equal(
    parseYouTubeChannelUrl('https://www.youtube.com/channel/UC1234567890123456789012')?.channelId,
    'UC1234567890123456789012'
  );
  assert.equal(parseYouTubeChannelUrl('https://youtube.com/@kodavelo')?.handle, '@kodavelo');
  assert.equal(parseYouTubeChannelUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), null);

  // Plain-text HTML stripping
  assert.equal(sanitizePlainText('Hello <b>world</b> <script>x</script>'), 'Hello world x');

  // Evidence upload guardrails (blocks SVG & >10MB)
  assert.equal(
    validateEvidenceMetadata({
      fileName: 's4a-export.png',
      mimeType: 'image/png',
      sizeBytes: 512_000,
      checksum: VALID_SHA256
    }).ok,
    true
  );
  assert.equal(
    validateEvidenceMetadata({
      fileName: 'payload.svg',
      mimeType: 'image/svg+xml',
      sizeBytes: 1024,
      checksum: VALID_SHA256
    }).ok,
    false
  );
  assert.equal(
    validateEvidenceMetadata({
      fileName: 'huge.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 11 * 1024 * 1024,
      checksum: VALID_SHA256
    }).ok,
    false
  );

  // Claim submission honeypot & consent check
  assert.equal(
    validateClaimSubmission({
      artistName: 'Bot Artist',
      email: 'bot@example.com',
      spotifyUrl: 'https://open.spotify.com/artist/1234567890abcdefghijkl',
      consent: true,
      website: 'https://spam.example'
    }).ok,
    false
  );

  // PII redaction across keys and free text
  const redacted = redactPii({
    email: 'artist@example.com',
    phone: '+234 803 555 0199',
    authorization: 'Bearer secret_token_value',
    nested: {
      note: 'Reach out to manager@demo.ng or call +234-809-123-4567 with Bearer abc123xyz',
      safeDate: '2026-12-23'
    }
  });

  assert.equal(redacted.email, '[REDACTED]');
  assert.equal(redacted.phone, '[REDACTED]');
  assert.equal(redacted.authorization, '[REDACTED]');
  assert.equal(redacted.nested.note.includes('manager@demo.ng'), false);
  assert.equal(redacted.nested.note.includes('809-123-4567'), false);
  assert.equal(redacted.nested.note.includes('abc123xyz'), false);
  assert.equal(redacted.nested.safeDate, '2026-12-23');

  const logEntry = createStructuredLog('info', 'claim.submitted', {
    contactEmail: 'hidden@example.com',
    artistSlug: 'koda-velo-demo'
  });
  assert.equal(logEntry.data.contactEmail, '[REDACTED]');
  assert.equal(logEntry.data.artistSlug, 'koda-velo-demo');
});

test('auth.ts enforces signed cookie integrity, RBAC, and mandatory admin MFA', () => {
  const adminNoMfa = createSessionToken({
    userId: 'user-admin-1',
    role: 'admin',
    mfaVerified: false
  });
  const parsedNoMfa = verifySessionToken(adminNoMfa);
  assert.ok(parsedNoMfa);
  const mfaFailure = requireAdminMfa(parsedNoMfa);
  assert.equal(mfaFailure.ok, false);
  if (!mfaFailure.ok) {
    assert.equal(mfaFailure.code, 'MFA_REQUIRED');
  }

  const adminWithMfa = createSessionToken({
    userId: 'user-admin-1',
    role: 'admin',
    mfaVerified: true
  });
  const parsedWithMfa = verifySessionToken(adminWithMfa);
  assert.equal(requireAdminMfa(parsedWithMfa).ok, true);

  // Tampered token rejected
  assert.equal(verifySessionToken(`${adminWithMfa}tampered`), null);

  // Non-admin rejected
  const artistToken = createSessionToken({
    userId: 'user-artist-1',
    role: 'artist',
    mfaVerified: true
  });
  const forbidden = requireAdminMfa(verifySessionToken(artistToken));
  assert.equal(forbidden.ok, false);
  if (!forbidden.ok) {
    assert.equal(forbidden.code, 'FORBIDDEN');
  }
});

test('requireArtistAccessOrAdminMfa blocks IDOR and enforces MFA for admin/reviewer sessions', async () => {
  const memberCheck = async (userId: string, artistId: string) =>
    userId === 'user-artist-1' && artistId === 'artist-owned-1';

  const artistSession = verifySessionToken(
    createSessionToken({ userId: 'user-artist-1', role: 'artist', mfaVerified: false })
  );
  // Own artist succeeds
  const ownOk = await requireArtistAccessOrAdminMfa(artistSession, 'artist-owned-1', memberCheck);
  assert.equal(ownOk.ok, true);

  // Another artist's ID is blocked (IDOR prevention)
  const idorBlocked = await requireArtistAccessOrAdminMfa(
    artistSession,
    'artist-other-2',
    memberCheck
  );
  assert.equal(idorBlocked.ok, false);
  if (!idorBlocked.ok) {
    assert.equal(idorBlocked.status, 403);
    assert.equal(idorBlocked.code, 'FORBIDDEN');
  }

  // Reviewer/admin without MFA is blocked with MFA_REQUIRED
  const reviewerNoMfa = verifySessionToken(
    createSessionToken({ userId: 'user-rev-1', role: 'reviewer', mfaVerified: false })
  );
  const mfaBlocked = await requireArtistAccessOrAdminMfa(
    reviewerNoMfa,
    'artist-other-2',
    memberCheck
  );
  assert.equal(mfaBlocked.ok, false);
  if (!mfaBlocked.ok) {
    assert.equal(mfaBlocked.status, 403);
    assert.equal(mfaBlocked.code, 'MFA_REQUIRED');
  }

  // Admin with MFA succeeds
  const adminWithMfa = verifySessionToken(
    createSessionToken({ userId: 'user-admin-1', role: 'admin', mfaVerified: true })
  );
  const adminOk = await requireArtistAccessOrAdminMfa(
    adminWithMfa,
    'artist-other-2',
    memberCheck
  );
  assert.equal(adminOk.ok, true);

  // Fan role is rejected
  const fanSession = verifySessionToken(
    createSessionToken({ userId: 'user-fan-1', role: 'fan', mfaVerified: true })
  );
  const fanBlocked = await requireArtistAccessOrAdminMfa(
    fanSession,
    'artist-owned-1',
    async () => true
  );
  assert.equal(fanBlocked.ok, false);
  if (!fanBlocked.ok) {
    assert.equal(fanBlocked.code, 'FORBIDDEN');
  }
});

