import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPublicScoreGate,
  computeCohortPercentiles,
  computeCohortSignalScores,
  getScoreBand,
  log1pTransform,
  UG_SIGNAL_MODEL_V1,
  winsorizeValues,
  type ScoreSnapshotInput
} from '../src/lib/signal-score.ts';
import { SYNTHETIC_ARTISTS, SYNTHETIC_SNAPSHOTS } from '../src/lib/synthetic-data.ts';

test('log1pTransform applies Math.log1p and rejects negative counts', () => {
  assert.equal(log1pTransform(0), 0);
  assert.equal(log1pTransform(999), Math.log1p(999));
  assert.throws(() => log1pTransform(-1), RangeError);
  assert.throws(() => log1pTransform(Number.NaN), RangeError);
});

test('winsorizeValues clamps extreme outliers to the 5th and 95th percentiles', () => {
  // 21 sorted points 0..20 -> p05 = 1, p95 = 19
  const entries = Array.from({ length: 21 }, (_, idx) => ({
    artistId: `a${idx}`,
    value: idx === 0 ? -1000 : idx === 20 ? 1_000_000 : idx
  }));

  const clamped = winsorizeValues(entries, 0.05, 0.95);
  assert.equal(clamped.get('a0'), 1);
  assert.equal(clamped.get('a20'), 19);
  assert.equal(clamped.get('a10'), 10);
});

test('computeCohortPercentiles implements 100 * (rank - 0.5) / N including ties', () => {
  const distinct = computeCohortPercentiles(
    [
      { artistId: 'a1', value: 10 },
      { artistId: 'a2', value: 20 },
      { artistId: 'a3', value: 30 },
      { artistId: 'a4', value: 40 }
    ],
    { applyLog1p: false, winsorize: false }
  );

  assert.equal(distinct.get('a1'), 12.5);
  assert.equal(distinct.get('a2'), 37.5);
  assert.equal(distinct.get('a3'), 62.5);
  assert.equal(distinct.get('a4'), 87.5);

  // Ties use average midrank: ranks 2 & 3 -> avgRank 2.5 -> 100 * (2.5 - 0.5) / 4 = 50
  const tied = computeCohortPercentiles(
    [
      { artistId: 'b1', value: 10 },
      { artistId: 'b2', value: 25 },
      { artistId: 'b3', value: 25 },
      { artistId: 'b4', value: 40 }
    ],
    { applyLog1p: false, winsorize: false }
  );
  assert.equal(tied.get('b1'), 12.5);
  assert.equal(tied.get('b2'), 50);
  assert.equal(tied.get('b3'), 50);
  assert.equal(tied.get('b4'), 87.5);
});

test('getScoreBand maps exact BLUEPRINT §4.3 band ranges', () => {
  assert.equal(getScoreBand(0), 'Early');
  assert.equal(getScoreBand(39.99), 'Early');
  assert.equal(getScoreBand(40), 'Building');
  assert.equal(getScoreBand(59.99), 'Building');
  assert.equal(getScoreBand(60), 'Breaking');
  assert.equal(getScoreBand(74.99), 'Breaking');
  assert.equal(getScoreBand(75), 'Leading');
  assert.equal(getScoreBand(89.99), 'Leading');
  assert.equal(getScoreBand(90), 'Flagship');
  assert.equal(getScoreBand(100), 'Flagship');
});

test('enforces 60% coverage floor and never substitutes 0 for missing metrics', () => {
  const artists = [{ artistId: 'low-cov' }, { artistId: 'two-pillar' }];
  const snapshots: ScoreSnapshotInput[] = [
    // low-cov: Audience Depth (35%) + Discovery Breadth (15%) = 50% < 60% (even with 2 waves 28d apart on non-momentum discovery)
    {
      id: 's1',
      artistId: 'low-cov',
      metricKey: 'verified_platform_count',
      value: 3,
      observedAt: '2026-11-10T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 's2',
      artistId: 'low-cov',
      metricKey: 'verified_platform_count',
      value: 4,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 's3',
      artistId: 'low-cov',
      metricKey: 'spotify_monthly_listeners',
      value: 50_000,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'B',
      publicDisplay: 'allowed'
    },

    // two-pillar: Audience Depth (35%) + Momentum (25%) = exactly 60% coverage (missing Engagement & Discovery!)
    {
      id: 's4',
      artistId: 'two-pillar',
      metricKey: 'spotify_monthly_listeners',
      value: 20_000,
      observedAt: '2026-11-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 's5',
      artistId: 'two-pillar',
      metricKey: 'spotify_monthly_listeners',
      value: 30_000,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    }
  ];

  const scores = computeCohortSignalScores(artists, snapshots);

  const lowCov = scores.get('low-cov')!;
  assert.equal(lowCov.coverage, 0.5);
  assert.equal(lowCov.score, null);
  assert.equal(lowCov.band, null);
  assert.equal(lowCov.status, 'insufficient_data');
  assert.equal(lowCov.leaderboardEligible, false);

  // two-pillar has Audience (35%) + Momentum (25%) = 60% -> eligible and NOT penalized with 0 for missing pillars
  const twoPillar = scores.get('two-pillar')!;
  assert.equal(twoPillar.coverage, 0.6);
  assert.equal(twoPillar.status, 'verified');
  assert.equal(twoPillar.leaderboardEligible, true);
  assert.notEqual(twoPillar.score, null);

  const engagement = twoPillar.breakdown.find((p) => p.pillar === 'engagement_quality')!;
  const discovery = twoPillar.breakdown.find((p) => p.pillar === 'discovery_breadth')!;
  assert.equal(engagement.available, false);
  assert.equal(engagement.score, null);
  assert.equal(discovery.available, false);
  assert.equal(discovery.score, null);

  // Verify score equals re-normalised weighted average of available pillars only (never zero-filled)
  const audience = twoPillar.breakdown.find((p) => p.pillar === 'audience_depth')!;
  const momentum = twoPillar.breakdown.find((p) => p.pillar === 'momentum')!;
  const expected = Math.round(((0.35 * audience.score! + 0.25 * momentum.score!) / 0.6) * 100) / 100;
  assert.equal(twoPillar.score, expected);
});

test('single snapshot or snapshots < 21 days apart block momentum and Choice B score', () => {
  const artists = [{ artistId: 'one-wave' }, { artistId: 'too-close' }, { artistId: 'diff-source' }];
  const snapshots: ScoreSnapshotInput[] = [
    // one-wave: 75% non-momentum coverage (Audience + Engagement + Discovery) but only 1 snapshot wave
    {
      id: 'w1',
      artistId: 'one-wave',
      metricKey: 'spotify_monthly_listeners',
      value: 80_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'w2',
      artistId: 'one-wave',
      metricKey: 'follower_to_listener_ratio',
      value: 0.25,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'w3',
      artistId: 'one-wave',
      metricKey: 'verified_platform_count',
      value: 3,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },

    // too-close: 2 snapshots only 20 days apart (< 21 day minimum)
    {
      id: 'tc1',
      artistId: 'too-close',
      metricKey: 'spotify_monthly_listeners',
      value: 50_000,
      observedAt: '2026-11-28T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'tc2',
      artistId: 'too-close',
      metricKey: 'spotify_monthly_listeners',
      value: 65_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'tc3',
      artistId: 'too-close',
      metricKey: 'follower_to_listener_ratio',
      value: 0.22,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },

    // diff-source: 2 snapshots 30 days apart but from DIFFERENT sources (not comparable!)
    {
      id: 'ds1',
      artistId: 'diff-source',
      metricKey: 'spotify_monthly_listeners',
      value: 40_000,
      observedAt: '2026-11-18T00:00:00.000Z',
      sourceId: 'source_alpha',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'ds2',
      artistId: 'diff-source',
      metricKey: 'spotify_monthly_listeners',
      value: 60_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'source_beta',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'ds3',
      artistId: 'diff-source',
      metricKey: 'follower_to_listener_ratio',
      value: 0.28,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'source_beta',
      confidence: 'B',
      publicDisplay: 'allowed'
    }
  ];

  const scores = computeCohortSignalScores(artists, snapshots);

  for (const id of ['one-wave', 'too-close', 'diff-source']) {
    const res = scores.get(id)!;
    assert.equal(res.score, null, `${id} must have score: null`);
    assert.equal(res.status, 'insufficient_data', `${id} must be insufficient_data`);
    assert.equal(res.leaderboardEligible, false, `${id} must not be leaderboardEligible`);
    const momentum = res.breakdown.find((p) => p.pillar === 'momentum')!;
    assert.equal(momentum.available, false, `${id} must not compute momentum`);
  }
});

test('Choice B: Grade C returns provisional & leaderboardEligible:false, Grade D excluded, Grade A/B returns verified & leaderboardEligible:true', () => {
  const artists = [
    { artistId: 'grade-c' },
    { artistId: 'grade-d' },
    { artistId: 'grade-b-verified' },
    { artistId: 'restricted-rights' },
    { artistId: 'opted-out-artist', optedOut: true }
  ];

  const snapshots: ScoreSnapshotInput[] = [
    // Grade C: exactly 21 days apart, 100% pillar coverage
    {
      id: 'c1',
      artistId: 'grade-c',
      metricKey: 'spotify_monthly_listeners',
      value: 30_000,
      observedAt: '2026-11-27T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'c2',
      artistId: 'grade-c',
      metricKey: 'spotify_monthly_listeners',
      value: 45_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'c3',
      artistId: 'grade-c',
      metricKey: 'follower_to_listener_ratio',
      value: 0.25,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'c4',
      artistId: 'grade-c',
      metricKey: 'verified_platform_count',
      value: 3,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },

    // Grade D: 30 days apart across all pillars, MUST be completely excluded
    {
      id: 'd1',
      artistId: 'grade-d',
      metricKey: 'spotify_monthly_listeners',
      value: 900_000,
      observedAt: '2026-11-18T00:00:00.000Z',
      sourceId: 'unverified_rumour',
      confidence: 'D',
      publicDisplay: 'allowed'
    },
    {
      id: 'd2',
      artistId: 'grade-d',
      metricKey: 'spotify_monthly_listeners',
      value: 1_200_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'unverified_rumour',
      confidence: 'D',
      publicDisplay: 'allowed'
    },
    {
      id: 'd3',
      artistId: 'grade-d',
      metricKey: 'follower_to_listener_ratio',
      value: 0.4,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'unverified_rumour',
      confidence: 'D',
      publicDisplay: 'allowed'
    },
    {
      id: 'd4',
      artistId: 'grade-d',
      metricKey: 'verified_platform_count',
      value: 5,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'unverified_rumour',
      confidence: 'D',
      publicDisplay: 'allowed'
    },

    // Grade B verified with publicDisplay: 'allowed' and 28 days span
    {
      id: 'b1',
      artistId: 'grade-b-verified',
      metricKey: 'spotify_monthly_listeners',
      value: 60_000,
      observedAt: '2026-11-20T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'b2',
      artistId: 'grade-b-verified',
      metricKey: 'spotify_monthly_listeners',
      value: 84_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'b3',
      artistId: 'grade-b-verified',
      metricKey: 'follower_to_listener_ratio',
      value: 0.3,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'A',
      publicDisplay: 'allowed'
    },
    {
      id: 'b4',
      artistId: 'grade-b-verified',
      metricKey: 'verified_platform_count',
      value: 4,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },

    // Restricted rights: Grade B but publicDisplay: 'restricted' -> excluded!
    {
      id: 'r1',
      artistId: 'restricted-rights',
      metricKey: 'spotify_monthly_listeners',
      value: 100_000,
      observedAt: '2026-11-20T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'restricted'
    },
    {
      id: 'r2',
      artistId: 'restricted-rights',
      metricKey: 'spotify_monthly_listeners',
      value: 120_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'restricted'
    }
  ];

  const scores = computeCohortSignalScores(artists, snapshots);

  const gradeC = scores.get('grade-c')!;
  assert.equal(gradeC.status, 'provisional');
  assert.equal(gradeC.isSelfReported, true);
  assert.equal(gradeC.leaderboardEligible, false);
  assert.equal(gradeC.confidence, 'C');
  assert.equal(gradeC.coverage, 1);
  assert.equal(gradeC.comparableSnapshotSpanDays, 21);
  assert.notEqual(gradeC.score, null);
  assert.notEqual(gradeC.band, null);

  // Pre-Gate 2 feature flag hides provisional score publicly
  const gated = applyPublicScoreGate(gradeC, { provisionalPublicScoreEnabled: false });
  assert.equal(gated.score, null);
  assert.equal(gated.status, 'insufficient_data');
  assert.equal(gated.leaderboardEligible, false);

  // Grade D strictly excluded
  const gradeD = scores.get('grade-d')!;
  assert.equal(gradeD.coverage, 0);
  assert.equal(gradeD.score, null);
  assert.equal(gradeD.status, 'insufficient_data');
  assert.equal(gradeD.leaderboardEligible, false);

  // Grade A/B verified + allowed
  const verified = scores.get('grade-b-verified')!;
  assert.equal(verified.status, 'verified');
  assert.equal(verified.isSelfReported, false);
  assert.equal(verified.leaderboardEligible, true);
  assert.equal(verified.confidence, 'B');
  assert.equal(verified.coverage, 1);
  assert.notEqual(verified.score, null);
  assert.equal(verified.modelVersion, UG_SIGNAL_MODEL_V1.version);

  // Restricted rights excluded
  const restricted = scores.get('restricted-rights')!;
  assert.equal(restricted.coverage, 0);
  assert.equal(restricted.score, null);
  assert.equal(restricted.status, 'insufficient_data');

  // Opt-out respected
  const optedOut = scores.get('opted-out-artist')!;
  assert.equal(optedOut.status, 'opted_out');
  assert.equal(optedOut.score, null);
  assert.equal(optedOut.leaderboardEligible, false);
});

test('supersedesId replaces prior snapshot without mutating history', () => {
  const artists = [{ artistId: 'a1' }, { artistId: 'a2' }];
  const snapshots: ScoreSnapshotInput[] = [
    {
      id: 'old-erroneous',
      artistId: 'a1',
      metricKey: 'spotify_monthly_listeners',
      value: 1_000_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'corrected',
      artistId: 'a1',
      metricKey: 'spotify_monthly_listeners',
      value: 10_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'B',
      publicDisplay: 'allowed',
      supersedesId: 'old-erroneous'
    },
    {
      id: 'a1-wave1',
      artistId: 'a1',
      metricKey: 'spotify_monthly_listeners',
      value: 9_000,
      observedAt: '2026-11-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'a2-wave1',
      artistId: 'a2',
      metricKey: 'spotify_monthly_listeners',
      value: 50_000,
      observedAt: '2026-11-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'a2-wave2',
      artistId: 'a2',
      metricKey: 'spotify_monthly_listeners',
      value: 60_000,
      observedAt: '2026-12-18T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'B',
      publicDisplay: 'allowed'
    }
  ];

  const scores = computeCohortSignalScores(artists, snapshots);
  const a1 = scores.get('a1')!;
  const a2 = scores.get('a2')!;

  // Because 'corrected' (10k) superseded 'old-erroneous' (1M), a1 must rank below a2 (60k)
  assert.ok(a1.score! < a2.score!);
  assert.ok(!a1.inputSnapshotIds.includes('old-erroneous'));
  assert.ok(a1.inputSnapshotIds.includes('corrected'));
});

test('synthetic demo dataset is strictly synthetic with zero real artist remnants', () => {
  const forbidden = [
    'scottyolorin',
    'egertton',
    'monochrome',
    'kobilou',
    'luwa.mp4',
    'zaylevelten',
    'davetheoracle',
    'wave$tar',
    '4253039',
    'glacier girl',
    'i.scdn.co'
  ];

  const serialized = JSON.stringify({ SYNTHETIC_ARTISTS, SYNTHETIC_SNAPSHOTS }).toLowerCase();
  for (const term of forbidden) {
    assert.equal(serialized.includes(term), false, `Synthetic data must not contain "${term}"`);
  }

  for (const artist of SYNTHETIC_ARTISTS) {
    assert.equal(artist.isSynthetic, true);
    assert.equal(artist.dataSource, 'synthetic-demo');
  }

  // Verify synthetic cohort computes cleanly and demonstrates both provisional and insufficient_data
  const scores = computeCohortSignalScores(
    SYNTHETIC_ARTISTS.map((a) => ({ artistId: a.id })),
    SYNTHETIC_SNAPSHOTS
  );
  assert.equal(scores.get(SYNTHETIC_ARTISTS[0]!.id)!.status, 'provisional');
  assert.equal(scores.get(SYNTHETIC_ARTISTS[0]!.id)!.leaderboardEligible, false);
  assert.equal(scores.get(SYNTHETIC_ARTISTS[2]!.id)!.status, 'insufficient_data'); // 1 wave only
  assert.equal(scores.get(SYNTHETIC_ARTISTS[3]!.id)!.status, 'insufficient_data'); // 35% coverage
});

test('missing momentum never yields verified/leaderboardEligible (BLUEPRINT.md §4.3)', () => {
  const artists = [
    { artistId: 'ab-75-no-momentum' },
    { artistId: 'c-75-no-momentum' },
    { artistId: 'ab-60-no-momentum' }
  ];

  const snapshots: ScoreSnapshotInput[] = [
    // Grade A/B artist with >=2 snapshots >=21 days apart ONLY on non-momentum metric (verified_platform_count)
    // plus 1 snapshot each of listeners (35%) & engagement (25%) -> coverage = 0.75, momentum.available === false
    {
      id: 'nm1',
      artistId: 'ab-75-no-momentum',
      metricKey: 'verified_platform_count',
      value: 3,
      observedAt: '2026-11-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'nm2',
      artistId: 'ab-75-no-momentum',
      metricKey: 'verified_platform_count',
      value: 4,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'nm3',
      artistId: 'ab-75-no-momentum',
      metricKey: 'spotify_monthly_listeners',
      value: 80_000,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'nm4',
      artistId: 'ab-75-no-momentum',
      metricKey: 'follower_to_listener_ratio',
      value: 0.25,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },

    // Grade C artist with same 75% non-momentum coverage and >=21d span on verified_platform_count
    {
      id: 'nmc1',
      artistId: 'c-75-no-momentum',
      metricKey: 'verified_platform_count',
      value: 2,
      observedAt: '2026-11-10T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'nmc2',
      artistId: 'c-75-no-momentum',
      metricKey: 'verified_platform_count',
      value: 3,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'nmc3',
      artistId: 'c-75-no-momentum',
      metricKey: 'spotify_monthly_listeners',
      value: 40_000,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },
    {
      id: 'nmc4',
      artistId: 'c-75-no-momentum',
      metricKey: 'follower_to_listener_ratio',
      value: 0.2,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'manual_evidence',
      confidence: 'C',
      publicDisplay: 'allowed'
    },

    // Grade A/B artist with coverage = 0.60 (Audience 35% + Engagement 25%), >=21d on non-momentum Engagement only -> <75% without momentum => insufficient_data!
    {
      id: 'nm60-1',
      artistId: 'ab-60-no-momentum',
      metricKey: 'follower_to_listener_ratio',
      value: 0.22,
      observedAt: '2026-11-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'nm60-2',
      artistId: 'ab-60-no-momentum',
      metricKey: 'follower_to_listener_ratio',
      value: 0.28,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    },
    {
      id: 'nm60-3',
      artistId: 'ab-60-no-momentum',
      metricKey: 'spotify_monthly_listeners',
      value: 50_000,
      observedAt: '2026-12-10T00:00:00.000Z',
      sourceId: 'licensed_provider',
      confidence: 'B',
      publicDisplay: 'allowed'
    }
  ];

  const scores = computeCohortSignalScores(artists, snapshots);

  const ab75 = scores.get('ab-75-no-momentum')!;
  assert.equal(ab75.coverage, 0.75);
  assert.equal(ab75.breakdown.find((p) => p.pillar === 'momentum')!.available, false);
  assert.equal(ab75.status, 'provisional');
  assert.equal(ab75.leaderboardEligible, false);
  assert.equal(ab75.isSelfReported, false);
  assert.equal(ab75.displayLabel, 'Reach & engagement only — momentum pending');
  assert.notEqual(ab75.score, null);

  const c75 = scores.get('c-75-no-momentum')!;
  assert.equal(c75.coverage, 0.75);
  assert.equal(c75.status, 'provisional');
  assert.equal(c75.leaderboardEligible, false);
  assert.equal(c75.isSelfReported, true);
  assert.equal(c75.displayLabel, 'Provisional (self-reported)');

  const ab60 = scores.get('ab-60-no-momentum')!;
  assert.equal(ab60.coverage, 0.6);
  assert.equal(ab60.score, null);
  assert.equal(ab60.status, 'insufficient_data');
  assert.equal(ab60.leaderboardEligible, false);
});

