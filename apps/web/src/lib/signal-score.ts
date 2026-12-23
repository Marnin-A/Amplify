/**
 * UG Signal Score v1.0 Engine — docs/BLUEPRINT.md §4.3 & §4.5 + Launch Choice B.
 *
 * Zero-dependency pure TypeScript module runnable natively on Node 22.
 *
 * Key invariants:
 * - Heavy-tailed count metrics transformed via `Math.log1p()`.
 * - Cohort values winsorised at the 5th and 95th percentiles before ranking.
 * - Cohort percentile rank: `100 * (rank - 0.5) / N` (midrank for ties).
 * - Four pillars: Audience depth 35%, Engagement quality 25%, Momentum 25%, Discovery breadth 15%.
 * - Coverage floor: `< 0.60` returns `score: null`, `status: 'insufficient_data'`.
 * - Missing metrics are NEVER substituted with 0.
 * - Grade D observations and `publicDisplay !== 'allowed'` observations are strictly excluded.
 * - Launch Choice B:
 *   - Requires `>= 2` comparable reviewed snapshots at least `21` days apart AND `>= 60%` coverage.
 *   - Grade C (self-reported) -> `status: 'provisional'`, `isSelfReported: true`, `leaderboardEligible: false`.
 *   - Grade A/B (`publicDisplay === 'allowed'`) -> `status: 'verified'`, `isSelfReported: false`, `leaderboardEligible: true`.
 */

import type { ConfidenceGrade, PublicDisplayStatus } from './adapters/types.ts';

export type PillarKey =
  | 'audience_depth'
  | 'engagement_quality'
  | 'momentum'
  | 'discovery_breadth';

export type ScoreStatus =
  | 'verified'
  | 'provisional'
  | 'insufficient_data'
  | 'opted_out';

export type ScoreBand =
  | 'Early'
  | 'Building'
  | 'Breaking'
  | 'Leading'
  | 'Flagship';

export interface MetricRule {
  pillar: PillarKey;
  weight: number;
  isHeavyTailedCount: boolean;
  /** Optional cap (e.g., cap platform count at 6 per BLUEPRINT.md §4.3). */
  cap?: number;
  /** Whether same-source >=21-day deltas on this metric can contribute to Momentum. */
  momentumEligible?: boolean;
  /** Minimum baseline denominator for momentum percentage delta to prevent tiny-base gaming. */
  momentumMinDenominator?: number;
}

export const UG_SIGNAL_MODEL_V1 = Object.freeze({
  version: 'ug-signal-v1.0',
  cohortRule: 'approved_nigerian_artists_with_verified_account',
  weights: Object.freeze({
    audience_depth: 0.35,
    engagement_quality: 0.25,
    momentum: 0.25,
    discovery_breadth: 0.15
  } satisfies Record<PillarKey, number>),
  minCoverage: 0.6,
  minComparableSnapshots: 2,
  minSnapshotSpanDays: 21,
  winsorizeLower: 0.05,
  winsorizeUpper: 0.95
});

export const DEFAULT_METRIC_RULES: Readonly<Record<string, MetricRule>> = Object.freeze({
  // Pillar 1: Audience depth (35%) — streaming weighted highest per §4.3
  spotify_monthly_listeners: {
    pillar: 'audience_depth',
    weight: 0.45,
    isHeavyTailedCount: true,
    momentumEligible: true,
    momentumMinDenominator: 100
  },
  boomplay_plays: {
    pillar: 'audience_depth',
    weight: 0.2,
    isHeavyTailedCount: true,
    momentumEligible: true,
    momentumMinDenominator: 250
  },
  audiomack_plays: {
    pillar: 'audience_depth',
    weight: 0.15,
    isHeavyTailedCount: true,
    momentumEligible: true,
    momentumMinDenominator: 250
  },
  youtube_subscribers: {
    pillar: 'audience_depth',
    weight: 0.1,
    isHeavyTailedCount: true,
    momentumEligible: true,
    momentumMinDenominator: 100
  },
  spotify_followers: {
    pillar: 'audience_depth',
    weight: 0.05,
    isHeavyTailedCount: true,
    momentumEligible: true,
    momentumMinDenominator: 100
  },
  instagram_followers: {
    pillar: 'audience_depth',
    weight: 0.05,
    isHeavyTailedCount: true,
    momentumEligible: true,
    momentumMinDenominator: 100
  },

  // Pillar 2: Engagement quality (25%)
  follower_to_listener_ratio: {
    pillar: 'engagement_quality',
    weight: 0.35,
    isHeavyTailedCount: false
  },
  instagram_median_engagement_rate: {
    pillar: 'engagement_quality',
    weight: 0.3,
    isHeavyTailedCount: false
  },
  youtube_median_like_rate: {
    pillar: 'engagement_quality',
    weight: 0.2,
    isHeavyTailedCount: false
  },
  first_party_save_rate: {
    pillar: 'engagement_quality',
    weight: 0.15,
    isHeavyTailedCount: false
  },

  // Pillar 4: Discovery breadth (15%)
  verified_platform_count: {
    pillar: 'discovery_breadth',
    weight: 0.4,
    isHeavyTailedCount: false,
    cap: 6
  },
  youtube_views: {
    pillar: 'discovery_breadth',
    weight: 0.25,
    isHeavyTailedCount: true,
    momentumEligible: true,
    momentumMinDenominator: 500
  },
  shazam_counts: {
    pillar: 'discovery_breadth',
    weight: 0.2,
    isHeavyTailedCount: true
  },
  playlist_adds: {
    pillar: 'discovery_breadth',
    weight: 0.15,
    isHeavyTailedCount: true
  }
});

export interface ScoreSnapshotInput {
  id: string;
  artistId: string;
  metricKey: string;
  value: number;
  observedAt: string;
  sourceId: string;
  confidence: ConfidenceGrade;
  publicDisplay: PublicDisplayStatus;
  derivativeScoreAllowed?: boolean;
  isStale?: boolean;
  supersedesId?: string | null;
}

export interface CohortArtistInput {
  artistId: string;
  optedOut?: boolean;
}

export interface MetricBreakdownItem {
  metricKey: string;
  rawValue: number;
  percentile: number;
  confidence: ConfidenceGrade;
  observedAt: string;
  sourceId: string;
  snapshotId: string;
  baselineSnapshotId?: string;
  spanDays?: number;
}

export interface PillarBreakdown {
  pillar: PillarKey;
  weight: number;
  score: number | null;
  available: boolean;
  metrics: MetricBreakdownItem[];
}

export interface SignalScoreResult {
  artistId: string;
  modelVersion: string;
  cohort: string;
  score: number | null;
  band: ScoreBand | null;
  status: ScoreStatus;
  displayLabel: string;
  confidence: ConfidenceGrade | null;
  coverage: number;
  isSelfReported: boolean;
  leaderboardEligible: boolean;
  comparableSnapshotSpanDays: number | null;
  asOf: string | null;
  reason: string | null;
  breakdown: PillarBreakdown[];
  inputSnapshotIds: string[];
}

export interface ComputeSignalOptions {
  cohort?: string;
  mode?: 'choice_b' | 'verified_only';
  metricRules?: Readonly<Record<string, MetricRule>>;
  minCoverage?: number;
  minSnapshotSpanDays?: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/**
 * Heavy-tailed count transform: `Math.log1p(x)` for non-negative counts.
 */
export function log1pTransform(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError('log1pTransform requires a finite non-negative value.');
  }
  return Math.log1p(value);
}

/**
 * Linear-interpolation quantile on an already-sorted ascending array of numbers.
 */
export function computeQuantile(sortedAscending: readonly number[], p: number): number {
  if (sortedAscending.length === 0) {
    throw new RangeError('Cannot compute quantile of an empty array.');
  }
  if (sortedAscending.length === 1) {
    return sortedAscending[0]!;
  }
  const boundedP = clamp(p, 0, 1);
  const pos = boundedP * (sortedAscending.length - 1);
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  const fraction = pos - lower;
  const loVal = sortedAscending[lower]!;
  const hiVal = sortedAscending[upper]!;
  return loVal + fraction * (hiVal - loVal);
}

/**
 * Winsorises a map of artistId -> numeric value at the 5th and 95th percentiles.
 */
export function winsorizeValues(
  entries: ReadonlyArray<{ artistId: string; value: number }>,
  lowerP = UG_SIGNAL_MODEL_V1.winsorizeLower,
  upperP = UG_SIGNAL_MODEL_V1.winsorizeUpper
): Map<string, number> {
  const result = new Map<string, number>();
  if (entries.length === 0) return result;

  const sorted = entries.map((e) => e.value).sort((a, b) => a - b);
  const pLow = computeQuantile(sorted, lowerP);
  const pHigh = computeQuantile(sorted, upperP);

  for (const entry of entries) {
    result.set(entry.artistId, clamp(entry.value, pLow, pHigh));
  }
  return result;
}

/**
 * Converts cohort values to percentile ranks using `100 * (rank - 0.5) / N` (BLUEPRINT.md §4.3).
 * Uses average rank (midrank) for ties so tied artists receive identical percentiles.
 */
export function computeCohortPercentiles(
  entries: ReadonlyArray<{ artistId: string; value: number }>,
  options: { applyLog1p?: boolean; winsorize?: boolean } = {}
): Map<string, number> {
  const result = new Map<string, number>();
  const n = entries.length;
  if (n === 0) return result;

  const transformed = entries.map((e) => ({
    artistId: e.artistId,
    value: options.applyLog1p ? log1pTransform(e.value) : e.value
  }));

  const winsorizedMap =
    options.winsorize === false
      ? new Map(transformed.map((e) => [e.artistId, e.value]))
      : winsorizeValues(transformed);

  const ordered = transformed
    .map((e) => ({ artistId: e.artistId, value: winsorizedMap.get(e.artistId)! }))
    .sort((a, b) => a.value - b.value);

  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && Math.abs(ordered[j + 1]!.value - ordered[i]!.value) <= 1e-12) {
      j += 1;
    }
    // 1-based ascending midrank across tied indices [i..j]
    const avgRank = (i + 1 + (j + 1)) / 2;
    const percentile = round2((100 * (avgRank - 0.5)) / n);
    for (let k = i; k <= j; k += 1) {
      result.set(ordered[k]!.artistId, percentile);
    }
    i = j + 1;
  }

  return result;
}

/**
 * Maps a numeric 0–100 UG Signal Score to its named band (BLUEPRINT.md §4.3).
 * Early (0–39), Building (40–59), Breaking (60–74), Leading (75–89), Flagship (90–100).
 */
export function getScoreBand(score: number): ScoreBand {
  if (score < 40) return 'Early';
  if (score < 60) return 'Building';
  if (score < 75) return 'Breaking';
  if (score < 90) return 'Leading';
  return 'Flagship';
}

interface MomentumPair {
  artistId: string;
  metricKey: string;
  sourceId: string;
  baseline: ScoreSnapshotInput;
  latest: ScoreSnapshotInput;
  spanDays: number;
  signedLogDelta: number;
  cappedPct: number;
}

/**
 * Computes UG Signal Score v1.0 for every artist in a cohort.
 */
export function computeCohortSignalScores(
  artists: readonly CohortArtistInput[],
  snapshots: readonly ScoreSnapshotInput[],
  options: ComputeSignalOptions = {}
): Map<string, SignalScoreResult> {
  const cohortName = options.cohort ?? UG_SIGNAL_MODEL_V1.cohortRule;
  const mode = options.mode ?? 'choice_b';
  const metricRules = options.metricRules ?? DEFAULT_METRIC_RULES;
  const minCoverage = options.minCoverage ?? UG_SIGNAL_MODEL_V1.minCoverage;
  const minSpanDays = options.minSnapshotSpanDays ?? UG_SIGNAL_MODEL_V1.minSnapshotSpanDays;

  const artistIds = new Set(artists.map((a) => a.artistId));
  const optedOutIds = new Set(artists.filter((a) => a.optedOut).map((a) => a.artistId));

  // 1. Exclude superseded rows (append-only corrections via supersedesId)
  const supersededIds = new Set<string>();
  for (const snap of snapshots) {
    if (snap.supersedesId) {
      supersededIds.add(snap.supersedesId);
    }
  }

  // 2. Filter eligible observations:
  //    - Exclude Grade D unconditionally
  //    - Exclude publicDisplay !== 'allowed'
  //    - Exclude derivativeScoreAllowed === false
  //    - Exclude stale or invalid/negative values
  //    - Exclude Grade C if mode === 'verified_only'
  const eligible: ScoreSnapshotInput[] = [];
  for (const snap of snapshots) {
    if (!artistIds.has(snap.artistId) || optedOutIds.has(snap.artistId)) continue;
    if (supersededIds.has(snap.id)) continue;
    if (snap.confidence === 'D') continue;
    if (mode === 'verified_only' && snap.confidence === 'C') continue;
    if (snap.publicDisplay !== 'allowed') continue;
    if (snap.derivativeScoreAllowed === false) continue;
    if (snap.isStale === true) continue;
    if (!Number.isFinite(snap.value) || snap.value < 0) continue;
    if (!Number.isFinite(Date.parse(snap.observedAt))) continue;
    if (!metricRules[snap.metricKey]) continue;
    eligible.push(snap);
  }

  // Group eligible snapshots by artistId -> metricKey -> sourceId sorted by observedAt asc
  const byArtist = new Map<string, ScoreSnapshotInput[]>();
  for (const snap of eligible) {
    const arr = byArtist.get(snap.artistId) ?? [];
    arr.push(snap);
    byArtist.set(snap.artistId, arr);
  }

  // 3. Identify latest snapshot per (artistId, metricKey) and comparable >=21-day pairs
  const latestByMetric = new Map<string, Map<string, ScoreSnapshotInput>>(); // metricKey -> artistId -> snap
  const artistMaxComparableSpan = new Map<string, number>();
  const artistHasVerifiedComparablePair = new Map<string, boolean>();
  const momentumPairsByMetric = new Map<string, MomentumPair[]>();

  for (const [artistId, artistSnaps] of byArtist.entries()) {
    const byMetricAndSource = new Map<string, ScoreSnapshotInput[]>();
    const latestPerMetric = new Map<string, ScoreSnapshotInput>();

    for (const snap of artistSnaps) {
      // Track latest snapshot per metric (tie-break: higher confidence A > B > C)
      const prevLatest = latestPerMetric.get(snap.metricKey);
      if (!prevLatest) {
        latestPerMetric.set(snap.metricKey, snap);
      } else {
        const snapTs = Date.parse(snap.observedAt);
        const prevTs = Date.parse(prevLatest.observedAt);
        if (snapTs > prevTs || (snapTs === prevTs && snap.confidence < prevLatest.confidence)) {
          latestPerMetric.set(snap.metricKey, snap);
        }
      }

      const groupKey = `${snap.metricKey}::${snap.sourceId}`;
      const list = byMetricAndSource.get(groupKey) ?? [];
      list.push(snap);
      byMetricAndSource.set(groupKey, list);
    }

    for (const [metricKey, snap] of latestPerMetric.entries()) {
      const mMap = latestByMetric.get(metricKey) ?? new Map<string, ScoreSnapshotInput>();
      mMap.set(artistId, snap);
      latestByMetric.set(metricKey, mMap);
    }

    // Check same-source comparable snapshots >= minSpanDays apart
    for (const groupSnaps of byMetricAndSource.values()) {
      if (groupSnaps.length < UG_SIGNAL_MODEL_V1.minComparableSnapshots) continue;
      const sorted = [...groupSnaps].sort(
        (a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt)
      );
      const latest = sorted[sorted.length - 1]!;
      const latestTs = Date.parse(latest.observedAt);

      // Find the most recent prior snapshot that is at least `minSpanDays` before `latest`
      let comparableBaseline: ScoreSnapshotInput | null = null;
      for (let idx = sorted.length - 2; idx >= 0; idx -= 1) {
        const candidate = sorted[idx]!;
        const spanDays = (latestTs - Date.parse(candidate.observedAt)) / MS_PER_DAY;
        if (spanDays >= minSpanDays) {
          comparableBaseline = candidate;
          break;
        }
      }

      if (!comparableBaseline) continue;
      const spanDays = round2((latestTs - Date.parse(comparableBaseline.observedAt)) / MS_PER_DAY);
      const prevBestSpan = artistMaxComparableSpan.get(artistId) ?? 0;
      if (spanDays > prevBestSpan) {
        artistMaxComparableSpan.set(artistId, spanDays);
      }

      if (
        (comparableBaseline.confidence === 'A' || comparableBaseline.confidence === 'B') &&
        (latest.confidence === 'A' || latest.confidence === 'B')
      ) {
        artistHasVerifiedComparablePair.set(artistId, true);
      }

      const rule = metricRules[latest.metricKey];
      if (rule?.momentumEligible) {
        const delta = latest.value - comparableBaseline.value;
        const minDenom = rule.momentumMinDenominator ?? 100;
        const cappedPct = clamp(delta / Math.max(comparableBaseline.value, minDenom), -0.5, 2.0);
        const signedLogDelta = Math.sign(delta) * Math.log1p(Math.abs(delta));
        const pairs = momentumPairsByMetric.get(latest.metricKey) ?? [];
        pairs.push({
          artistId,
          metricKey: latest.metricKey,
          sourceId: latest.sourceId,
          baseline: comparableBaseline,
          latest,
          spanDays,
          signedLogDelta,
          cappedPct
        });
        momentumPairsByMetric.set(latest.metricKey, pairs);
      }
    }
  }

  // 4. Compute cohort percentiles for non-momentum metrics
  const metricPercentiles = new Map<string, Map<string, number>>();
  for (const [metricKey, artistMap] of latestByMetric.entries()) {
    const rule = metricRules[metricKey];
    if (!rule) continue;
    const entries: Array<{ artistId: string; value: number }> = [];
    for (const [artistId, snap] of artistMap.entries()) {
      const cappedVal = rule.cap !== undefined ? Math.min(snap.value, rule.cap) : snap.value;
      entries.push({ artistId, value: cappedVal });
    }
    const pctMap = computeCohortPercentiles(entries, {
      applyLog1p: rule.isHeavyTailedCount,
      winsorize: true
    });
    metricPercentiles.set(metricKey, pctMap);
  }

  // 5. Compute cohort percentiles for Momentum pillar (50% signedLogDelta + 50% cappedPct)
  const artistMomentumItems = new Map<string, MetricBreakdownItem[]>();
  for (const [metricKey, pairs] of momentumPairsByMetric.entries()) {
    // Keep best pair per artist if multiple sources exist for the same metric
    const bestPairPerArtist = new Map<string, MomentumPair>();
    for (const pair of pairs) {
      const existing = bestPairPerArtist.get(pair.artistId);
      if (!existing || Date.parse(pair.latest.observedAt) > Date.parse(existing.latest.observedAt)) {
        bestPairPerArtist.set(pair.artistId, pair);
      }
    }
    const uniquePairs = [...bestPairPerArtist.values()];

    const absPct = computeCohortPercentiles(
      uniquePairs.map((p) => ({ artistId: p.artistId, value: p.signedLogDelta })),
      { applyLog1p: false, winsorize: true }
    );
    const relPct = computeCohortPercentiles(
      uniquePairs.map((p) => ({ artistId: p.artistId, value: p.cappedPct })),
      { applyLog1p: false, winsorize: true }
    );

    for (const pair of uniquePairs) {
      const combined = round2(
        0.5 * (absPct.get(pair.artistId) ?? 50) + 0.5 * (relPct.get(pair.artistId) ?? 50)
      );
      const worstConfidence: ConfidenceGrade =
        pair.latest.confidence === 'C' || pair.baseline.confidence === 'C'
          ? 'C'
          : pair.latest.confidence === 'B' || pair.baseline.confidence === 'B'
            ? 'B'
            : 'A';

      const items = artistMomentumItems.get(pair.artistId) ?? [];
      items.push({
        metricKey: `${metricKey}_momentum`,
        rawValue: round4(pair.cappedPct),
        percentile: combined,
        confidence: worstConfidence,
        observedAt: pair.latest.observedAt,
        sourceId: pair.sourceId,
        snapshotId: pair.latest.id,
        baselineSnapshotId: pair.baseline.id,
        spanDays: pair.spanDays
      });
      artistMomentumItems.set(pair.artistId, items);
    }
  }

  // 6. Assemble per-artist pillar breakdown, coverage, and Launch Choice B decision
  const results = new Map<string, SignalScoreResult>();

  for (const artist of artists) {
    if (artist.optedOut) {
      results.set(artist.artistId, {
        artistId: artist.artistId,
        modelVersion: UG_SIGNAL_MODEL_V1.version,
        cohort: cohortName,
        score: null,
        band: null,
        status: 'opted_out',
        displayLabel: 'Unranked (artist opt-out)',
        confidence: null,
        coverage: 0,
        isSelfReported: false,
        leaderboardEligible: false,
        comparableSnapshotSpanDays: null,
        asOf: null,
        reason: 'Artist has opted out of public ranking (BLUEPRINT.md §9.3).',
        breakdown: [],
        inputSnapshotIds: []
      });
      continue;
    }

    const pillarBuckets: Record<
      Exclude<PillarKey, 'momentum'>,
      Array<{ item: MetricBreakdownItem; weight: number }>
    > = {
      audience_depth: [],
      engagement_quality: [],
      discovery_breadth: []
    };

    for (const [metricKey, artistMap] of latestByMetric.entries()) {
      const snap = artistMap.get(artist.artistId);
      if (!snap) continue;
      const rule = metricRules[metricKey];
      if (!rule || rule.pillar === 'momentum') continue;
      const percentile = metricPercentiles.get(metricKey)?.get(artist.artistId);
      if (percentile === undefined) continue;

      pillarBuckets[rule.pillar].push({
        weight: rule.weight,
        item: {
          metricKey,
          rawValue: snap.value,
          percentile,
          confidence: snap.confidence,
          observedAt: snap.observedAt,
          sourceId: snap.sourceId,
          snapshotId: snap.id
        }
      });
    }

    const momentumItems = artistMomentumItems.get(artist.artistId) ?? [];

    const pillars: PillarBreakdown[] = (
      ['audience_depth', 'engagement_quality', 'momentum', 'discovery_breadth'] as const
    ).map((pillarKey) => {
      const pillarWeight = UG_SIGNAL_MODEL_V1.weights[pillarKey];

      if (pillarKey === 'momentum') {
        if (momentumItems.length === 0) {
          return {
            pillar: pillarKey,
            weight: pillarWeight,
            score: null,
            available: false,
            metrics: []
          };
        }
        const avg =
          momentumItems.reduce((sum, item) => sum + item.percentile, 0) / momentumItems.length;
        return {
          pillar: pillarKey,
          weight: pillarWeight,
          score: round2(avg),
          available: true,
          metrics: momentumItems
        };
      }

      const bucket = pillarBuckets[pillarKey];
      if (bucket.length === 0) {
        return {
          pillar: pillarKey,
          weight: pillarWeight,
          score: null,
          available: false,
          metrics: []
        };
      }
      const weightSum = bucket.reduce((sum, b) => sum + b.weight, 0);
      const weightedAvg =
        bucket.reduce((sum, b) => sum + b.weight * b.item.percentile, 0) / weightSum;

      return {
        pillar: pillarKey,
        weight: pillarWeight,
        score: round2(weightedAvg),
        available: true,
        metrics: bucket.map((b) => b.item)
      };
    });

    const availablePillars = pillars.filter((p) => p.available && p.score !== null);
    const coverage = round4(availablePillars.reduce((sum, p) => sum + p.weight, 0));

    const contributingItems = availablePillars.flatMap((p) => p.metrics);
    const inputSnapshotIds = Array.from(
      new Set(
        contributingItems.flatMap((m) =>
          m.baselineSnapshotId ? [m.snapshotId, m.baselineSnapshotId] : [m.snapshotId]
        )
      )
    );

    const latestObservedMs = contributingItems.reduce(
      (max, item) => Math.max(max, Date.parse(item.observedAt)),
      0
    );
    const asOf = latestObservedMs > 0 ? new Date(latestObservedMs).toISOString() : null;
    const maxSpanDays = artistMaxComparableSpan.get(artist.artistId) ?? null;

    const hasGradeC = contributingItems.some((m) => m.confidence === 'C');
    const hasGradeB = contributingItems.some((m) => m.confidence === 'B');
    const overallConfidence: ConfidenceGrade | null =
      contributingItems.length === 0 ? null : hasGradeC ? 'C' : hasGradeB ? 'B' : 'A';

    // Gate 1: 60% coverage floor
    if (coverage + 1e-9 < minCoverage) {
      results.set(artist.artistId, {
        artistId: artist.artistId,
        modelVersion: UG_SIGNAL_MODEL_V1.version,
        cohort: cohortName,
        score: null,
        band: null,
        status: 'insufficient_data',
        displayLabel: 'Insufficient Data',
        confidence: overallConfidence,
        coverage,
        isSelfReported: hasGradeC,
        leaderboardEligible: false,
        comparableSnapshotSpanDays: maxSpanDays,
        asOf,
        reason: `Coverage is ${Math.round(coverage * 100)}% (minimum ${Math.round(minCoverage * 100)}% required). Missing pillars are never filled with zero.`,
        breakdown: pillars,
        inputSnapshotIds
      });
      continue;
    }

    // Gate 2: Launch Choice B & §4.5 — at least 2 comparable reviewed snapshots >= 21 days apart
    if (maxSpanDays === null || maxSpanDays < minSpanDays) {
      results.set(artist.artistId, {
        artistId: artist.artistId,
        modelVersion: UG_SIGNAL_MODEL_V1.version,
        cohort: cohortName,
        score: null,
        band: null,
        status: 'insufficient_data',
        displayLabel: 'Insufficient Data',
        confidence: overallConfidence,
        coverage,
        isSelfReported: hasGradeC,
        leaderboardEligible: false,
        comparableSnapshotSpanDays: maxSpanDays,
        asOf,
        reason: `Requires at least ${UG_SIGNAL_MODEL_V1.minComparableSnapshots} comparable reviewed snapshots at least ${minSpanDays} days apart.`,
        breakdown: pillars,
        inputSnapshotIds
      });
      continue;
    }

    // Compute final weighted score across available pillars (re-normalised by available weight)
    const weightedSum = availablePillars.reduce(
      (sum, p) => sum + p.weight * (p.score as number),
      0
    );
    const finalScore = round2(clamp(weightedSum / coverage, 0, 100));
    const band = getScoreBand(finalScore);

    const hasMomentum = pillars.find((p) => p.pillar === 'momentum')?.available === true;
    const hasVerifiedPair = artistHasVerifiedComparablePair.get(artist.artistId) === true;

    // BLUEPRINT.md §4.3: Missing momentum must NEVER produce a verified leaderboard-eligible score.
    // If momentum is missing: require >= 75% remaining pillar coverage for provisional display;
    // below 75% return insufficient_data (score: null).
    if (!hasMomentum) {
      if (coverage + 1e-9 < 0.75) {
        results.set(artist.artistId, {
          artistId: artist.artistId,
          modelVersion: UG_SIGNAL_MODEL_V1.version,
          cohort: cohortName,
          score: null,
          band: null,
          status: 'insufficient_data',
          displayLabel: 'Insufficient Data',
          confidence: overallConfidence,
          coverage,
          isSelfReported: hasGradeC,
          leaderboardEligible: false,
          comparableSnapshotSpanDays: maxSpanDays,
          asOf,
          reason: `Momentum is unavailable and non-momentum coverage is ${Math.round(coverage * 100)}% (minimum 75% required when momentum is pending).`,
          breakdown: pillars,
          inputSnapshotIds
        });
        continue;
      }

      const isSelfReportedOnly = hasGradeC || !hasVerifiedPair;
      results.set(artist.artistId, {
        artistId: artist.artistId,
        modelVersion: UG_SIGNAL_MODEL_V1.version,
        cohort: cohortName,
        score: finalScore,
        band,
        status: 'provisional',
        displayLabel: isSelfReportedOnly
          ? 'Provisional (self-reported)'
          : 'Reach & engagement only — momentum pending',
        confidence: isSelfReportedOnly ? 'C' : overallConfidence,
        coverage,
        isSelfReported: isSelfReportedOnly,
        leaderboardEligible: false,
        comparableSnapshotSpanDays: maxSpanDays,
        asOf,
        reason: isSelfReportedOnly
          ? 'Provisional self-reported reach & engagement only — momentum pending. Excluded from verified totals and headline leaderboards.'
          : 'Reach & engagement only — momentum pending. Excluded from headline leaderboards until momentum is measured across >=2 comparable snapshots >=21 days apart.',
        breakdown: pillars,
        inputSnapshotIds
      });
      continue;
    }

    if (hasGradeC || !hasVerifiedPair) {
      results.set(artist.artistId, {
        artistId: artist.artistId,
        modelVersion: UG_SIGNAL_MODEL_V1.version,
        cohort: cohortName,
        score: finalScore,
        band,
        status: 'provisional',
        displayLabel: 'Provisional (self-reported)',
        confidence: 'C',
        coverage,
        isSelfReported: true,
        leaderboardEligible: false,
        comparableSnapshotSpanDays: maxSpanDays,
        asOf,
        reason:
          'Computed from reviewed Grade C artist-supplied evidence across >=2 snapshots >=21 days apart. Excluded from verified totals and headline leaderboards.',
        breakdown: pillars,
        inputSnapshotIds
      });
    } else {
      results.set(artist.artistId, {
        artistId: artist.artistId,
        modelVersion: UG_SIGNAL_MODEL_V1.version,
        cohort: cohortName,
        score: finalScore,
        band,
        status: 'verified',
        displayLabel: 'Verified UG Signal',
        confidence: overallConfidence,
        coverage,
        isSelfReported: false,
        leaderboardEligible: true,
        comparableSnapshotSpanDays: maxSpanDays,
        asOf,
        reason: null,
        breakdown: pillars,
        inputSnapshotIds
      });
    }
  }

  return results;
}

/**
 * Applies the Gate 2 `provisional_public_score` feature flag for public-facing surfaces.
 * When the flag is false (default until Gate 2), provisional Grade C scores stay hidden publicly
 * and return `score: null`, `status: 'insufficient_data'` with an honest explanation.
 */
export function applyPublicScoreGate(
  result: SignalScoreResult,
  options: { provisionalPublicScoreEnabled: boolean }
): SignalScoreResult {
  if (result.status === 'provisional' && !options.provisionalPublicScoreEnabled) {
    return {
      ...result,
      score: null,
      band: null,
      status: 'insufficient_data',
      displayLabel: 'Score Hidden (Pre-Gate 2)',
      leaderboardEligible: false,
      reason:
        'Provisional Grade C scores are gated off publicly until Gate 2 sign-off (feature flag provisional_public_score=false).'
    };
  }
  return result;
}
