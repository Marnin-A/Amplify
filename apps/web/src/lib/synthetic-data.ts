/**
 * Clearly labelled synthetic Nigerian underground demo dataset for local preview,
 * staging, and seed scripts (BLUEPRINT.md §5.5 & §12.1).
 *
 * ZERO real artist names, ZERO real Spotify IDs, ZERO real metrics, ZERO real photos.
 */

import type { ConfidenceGrade, PublicDisplayStatus, SnapshotMethod } from './adapters/types.ts';
import type { ScoreSnapshotInput } from './signal-score.ts';

export interface MetricDefinitionSeed {
  key: string;
  label: string;
  unit: string;
  platform: string;
  pillar: 'audience_depth' | 'engagement_quality' | 'momentum' | 'discovery_breadth' | 'context';
  description: string;
  whatItIsNot: string;
  direction: 'higher_is_better' | 'lower_is_better' | 'neutral';
  aggregation: 'latest' | 'median' | 'sum_deduped' | 'delta';
  freshnessHours: number;
  isPublic: boolean;
}

export interface DataSourceSeed {
  key: string;
  name: string;
  type: 'official_api' | 'licensed_provider' | 'artist_evidence' | 'first_party' | 'synthetic_demo';
  licenceStatus: 'granted' | 'negotiating' | 'restricted' | 'artist_consented' | 'demo_only';
  termsUrl: string | null;
  reliabilityTier: ConfidenceGrade;
  publicDisplayAllowed: boolean;
  derivativeScoreAllowed: boolean;
  storageDays: number | null;
  notes: string;
}

export interface SyntheticPlatformAccount {
  id: string;
  platform: 'spotify' | 'youtube' | 'instagram' | 'boomplay' | 'audiomack';
  externalId: string;
  handle: string;
  url: string;
  ownershipStatus: 'verified' | 'pending' | 'unverified';
  isPrimary: boolean;
}

export interface SyntheticArtistRecord {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  bio: string;
  city: string;
  country: string;
  genres: string[];
  status: 'approved';
  verifiedIdentity: boolean;
  verifiedAccountOwnership: boolean;
  verifiedMetricSource: boolean;
  verifiedFinancials: boolean;
  isSynthetic: true;
  dataSource: 'synthetic-demo';
  syntheticNotice: string;
  platformAccounts: SyntheticPlatformAccount[];
}

export interface SyntheticSnapshotRecord extends ScoreSnapshotInput {
  unit: string;
  periodStart: string | null;
  periodEnd: string | null;
  capturedAt: string;
  sourceName: string;
  sourceUrl: string | null;
  method: SnapshotMethod;
  isEstimate: boolean;
  note: string;
  isSynthetic: true;
}

export const SYNTHETIC_NOTICE =
  'Synthetic placeholder dataset for local preview and staging only. Not a real artist or real audience metric.';

export const METRIC_DEFINITIONS_CATALOG: readonly MetricDefinitionSeed[] = [
  {
    key: 'spotify_monthly_listeners',
    label: 'Spotify Monthly Listeners',
    unit: 'listeners',
    platform: 'spotify',
    pillar: 'audience_depth',
    description:
      'Unique Spotify listeners over a rolling 28-day window supplied via artist-consented Spotify for Artists export or licensed feed.',
    whatItIsNot:
      'Not unique fans across artists, not revenue, and includes programmed/playlist listening.',
    direction: 'higher_is_better',
    aggregation: 'latest',
    freshnessHours: 168,
    isPublic: true
  },
  {
    key: 'boomplay_plays',
    label: 'Boomplay Total Plays',
    unit: 'plays',
    platform: 'boomplay',
    pillar: 'audience_depth',
    description: 'Cumulative plays reported from verified Boomplay for Artists dashboard exports.',
    whatItIsNot: 'Not unique listeners or global reach; regional African DSP consumption signal.',
    direction: 'higher_is_better',
    aggregation: 'latest',
    freshnessHours: 168,
    isPublic: true
  },
  {
    key: 'audiomack_plays',
    label: 'Audiomack Total Plays',
    unit: 'plays',
    platform: 'audiomack',
    pillar: 'audience_depth',
    description: 'Cumulative stream plays reported via artist-supplied Audiomack Creator dashboard.',
    whatItIsNot: 'Not revenue or deduplicated audience size.',
    direction: 'higher_is_better',
    aggregation: 'latest',
    freshnessHours: 168,
    isPublic: true
  },
  {
    key: 'youtube_subscribers',
    label: 'YouTube Channel Subscribers',
    unit: 'subscribers',
    platform: 'youtube',
    pillar: 'audience_depth',
    description:
      'Official YouTube Data API v3 channel subscriber count (rounded down to 3 significant figures by YouTube).',
    whatItIsNot: 'Not monthly active viewers or unique people.',
    direction: 'higher_is_better',
    aggregation: 'latest',
    freshnessHours: 168,
    isPublic: true
  },
  {
    key: 'youtube_views',
    label: 'YouTube Channel Views',
    unit: 'views',
    platform: 'youtube',
    pillar: 'discovery_breadth',
    description: 'Cumulative public channel views from YouTube Data API v3.',
    whatItIsNot: 'Not unique viewers or completed watches; includes autoplay.',
    direction: 'higher_is_better',
    aggregation: 'latest',
    freshnessHours: 168,
    isPublic: true
  },
  {
    key: 'follower_to_listener_ratio',
    label: 'Follower-to-Listener Ratio',
    unit: 'ratio',
    platform: 'spotify',
    pillar: 'engagement_quality',
    description:
      'Ratio of accumulated Spotify followers to rolling 28-day monthly listeners, measuring repeat fan conversion.',
    whatItIsNot: 'Not a guarantee of ticket sales or revenue; omitted if denominator is too small.',
    direction: 'higher_is_better',
    aggregation: 'latest',
    freshnessHours: 168,
    isPublic: true
  },
  {
    key: 'instagram_median_engagement_rate',
    label: 'Instagram Median Engagement Rate',
    unit: 'ratio',
    platform: 'instagram',
    pillar: 'engagement_quality',
    description:
      'Median interactions divided by followers across recent posts on a claimed professional Instagram account.',
    whatItIsNot: 'Not a universal quality verdict; uses median rather than mean to limit viral skew.',
    direction: 'higher_is_better',
    aggregation: 'median',
    freshnessHours: 168,
    isPublic: true
  },
  {
    key: 'verified_platform_count',
    label: 'Verified Active Platforms',
    unit: 'platforms',
    platform: 'cross_platform',
    pillar: 'discovery_breadth',
    description:
      'Number of independent verified platform accounts meeting meaningful activity thresholds (capped at 6).',
    whatItIsNot: 'Empty placeholder accounts are excluded; capped to prevent gaming.',
    direction: 'higher_is_better',
    aggregation: 'latest',
    freshnessHours: 336,
    isPublic: true
  }
];

export const DATA_SOURCES_CATALOG: readonly DataSourceSeed[] = [
  {
    key: 'manual_evidence',
    name: 'Artist-Consented First-Party Evidence (ManualEvidenceAdapter)',
    type: 'artist_evidence',
    licenceStatus: 'artist_consented',
    termsUrl: null,
    reliabilityTier: 'C',
    publicDisplayAllowed: true,
    derivativeScoreAllowed: true,
    storageDays: 365,
    notes:
      'Primary Phase 2 bootstrap path. Reviewed artist exports from Spotify for Artists, YouTube Studio, Boomplay, and Audiomack. Grade C powers provisional self-reported display only; excluded from headline leaderboards.'
  },
  {
    key: 'youtube_data_api_v3',
    name: 'YouTube Data API v3 (YouTubeAdapter)',
    type: 'official_api',
    licenceStatus: 'granted',
    termsUrl: 'https://developers.google.com/youtube/terms/api-services-terms-of-service',
    reliabilityTier: 'B',
    publicDisplayAllowed: true,
    derivativeScoreAllowed: false,
    storageDays: 30,
    notes:
      'Official free-quota API (10,000 units/day). Public display subject to YouTube attribution; subscriber counts rounded down to 3 significant figures. Derivative score gated pending legal review.'
  },
  {
    key: 'licensed_chartmetric',
    name: 'Licensed Analytics Provider — Chartmetric / Soundcharts / Viberate',
    type: 'licensed_provider',
    licenceStatus: 'negotiating',
    termsUrl: null,
    reliabilityTier: 'B',
    publicDisplayAllowed: false,
    derivativeScoreAllowed: false,
    storageDays: 0,
    notes:
      'Hard-gated behind written public-display and derivative-score licence addendum (BLUEPRINT.md §5.2–5.3). Blocked from public output until contract sign-off.'
  },
  {
    key: 'spotify_web_api',
    name: 'Spotify Official Web API (Metadata Only)',
    type: 'official_api',
    licenceStatus: 'restricted',
    termsUrl: 'https://developer.spotify.com/policy',
    reliabilityTier: 'D',
    publicDisplayAllowed: false,
    derivativeScoreAllowed: false,
    storageDays: 0,
    notes:
      'Spotify Developer Policy prohibits creating derived listenership metrics or artist rankings from Spotify Content; ArtistObject exposes no monthly listeners or followers. Never used to power UG Signal Score.'
  },
  {
    key: 'synthetic_demo',
    name: 'Synthetic Staging & Preview Fixtures',
    type: 'synthetic_demo',
    licenceStatus: 'demo_only',
    termsUrl: null,
    reliabilityTier: 'C',
    publicDisplayAllowed: true,
    derivativeScoreAllowed: true,
    storageDays: null,
    notes:
      'Clearly-labelled synthetic placeholder records used strictly when DATABASE_URL is unset or in staging previews. Zero real artist data.'
  }
];

export const SYNTHETIC_ARTISTS: readonly SyntheticArtistRecord[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    slug: 'koda-velo-demo',
    name: 'Koda Velo (Synthetic Demo)',
    aliases: ['KodaV', 'KV PH'],
    bio: 'Synthetic Port Harcourt alté and afro-fusion demo profile demonstrating two reviewed Grade C snapshot waves 28 days apart.',
    city: 'Port Harcourt',
    country: 'NG',
    genres: ['Alté', 'Afro-fusion'],
    status: 'approved',
    verifiedIdentity: false,
    verifiedAccountOwnership: true,
    verifiedMetricSource: false,
    verifiedFinancials: false,
    isSynthetic: true,
    dataSource: 'synthetic-demo',
    syntheticNotice: SYNTHETIC_NOTICE,
    platformAccounts: [
      {
        id: '20000000-0000-4000-8000-000000000001',
        platform: 'spotify',
        externalId: 'SYNTH00000000000000001',
        handle: 'koda-velo-demo',
        url: 'https://example.com/synthetic/spotify/SYNTH00000000000000001',
        ownershipStatus: 'verified',
        isPrimary: true
      },
      {
        id: '20000000-0000-4000-8000-000000000002',
        platform: 'youtube',
        externalId: 'UCSYNTH00000000000000001',
        handle: '@kodavelodemo',
        url: 'https://example.com/synthetic/youtube/UCSYNTH00000000000000001',
        ownershipStatus: 'verified',
        isPrimary: false
      }
    ]
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    slug: 'naira-ghost-demo',
    name: 'Naira Ghost (Synthetic Demo)',
    aliases: ['NGhost'],
    bio: 'Synthetic Lagos street-hop and grime demo profile with multi-platform Boomplay and Spotify for Artists self-reported waves.',
    city: 'Lagos',
    country: 'NG',
    genres: ['Street-hop', 'Grime'],
    status: 'approved',
    verifiedIdentity: false,
    verifiedAccountOwnership: true,
    verifiedMetricSource: false,
    verifiedFinancials: false,
    isSynthetic: true,
    dataSource: 'synthetic-demo',
    syntheticNotice: SYNTHETIC_NOTICE,
    platformAccounts: [
      {
        id: '20000000-0000-4000-8000-000000000003',
        platform: 'spotify',
        externalId: 'SYNTH00000000000000002',
        handle: 'naira-ghost-demo',
        url: 'https://example.com/synthetic/spotify/SYNTH00000000000000002',
        ownershipStatus: 'verified',
        isPrimary: true
      }
    ]
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    slug: 'zaria-pulse-demo',
    name: 'Zaria Pulse (Synthetic Demo)',
    aliases: ['ZPulse'],
    bio: 'Synthetic Abuja afro-trap demo profile with only one snapshot wave — demonstrates honest Insufficient Data status before the 21-day second wave.',
    city: 'Abuja',
    country: 'NG',
    genres: ['Afro-trap', 'Drill'],
    status: 'approved',
    verifiedIdentity: false,
    verifiedAccountOwnership: true,
    verifiedMetricSource: false,
    verifiedFinancials: false,
    isSynthetic: true,
    dataSource: 'synthetic-demo',
    syntheticNotice: SYNTHETIC_NOTICE,
    platformAccounts: [
      {
        id: '20000000-0000-4000-8000-000000000004',
        platform: 'spotify',
        externalId: 'SYNTH00000000000000003',
        handle: 'zaria-pulse-demo',
        url: 'https://example.com/synthetic/spotify/SYNTH00000000000000003',
        ownershipStatus: 'verified',
        isPrimary: true
      }
    ]
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    slug: 'edo-static-demo',
    name: 'Edo Static (Synthetic Demo)',
    aliases: ['Static BN'],
    bio: 'Synthetic Benin City punk-rap demo profile with only 35% pillar coverage — demonstrates the 60% coverage floor without zero-filling missing metrics.',
    city: 'Benin City',
    country: 'NG',
    genres: ['Punk-rap', 'Afrobeats'],
    status: 'approved',
    verifiedIdentity: false,
    verifiedAccountOwnership: false,
    verifiedMetricSource: false,
    verifiedFinancials: false,
    isSynthetic: true,
    dataSource: 'synthetic-demo',
    syntheticNotice: SYNTHETIC_NOTICE,
    platformAccounts: [
      {
        id: '20000000-0000-4000-8000-000000000005',
        platform: 'spotify',
        externalId: 'SYNTH00000000000000004',
        handle: 'edo-static-demo',
        url: 'https://example.com/synthetic/spotify/SYNTH00000000000000004',
        ownershipStatus: 'pending',
        isPrimary: true
      }
    ]
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    slug: 'ibadan-tape-demo',
    name: 'Ibadan Tape (Synthetic Demo)',
    aliases: ['IB Tape'],
    bio: 'Synthetic Ibadan lo-fi afro electronic demo profile with two Grade C waves 24 days apart.',
    city: 'Ibadan',
    country: 'NG',
    genres: ['Lo-fi Afro', 'Electronic'],
    status: 'approved',
    verifiedIdentity: false,
    verifiedAccountOwnership: true,
    verifiedMetricSource: false,
    verifiedFinancials: false,
    isSynthetic: true,
    dataSource: 'synthetic-demo',
    syntheticNotice: SYNTHETIC_NOTICE,
    platformAccounts: [
      {
        id: '20000000-0000-4000-8000-000000000006',
        platform: 'spotify',
        externalId: 'SYNTH00000000000000005',
        handle: 'ibadan-tape-demo',
        url: 'https://example.com/synthetic/spotify/SYNTH00000000000000005',
        ownershipStatus: 'verified',
        isPrimary: true
      }
    ]
  },
  {
    id: '10000000-0000-4000-8000-000000000006',
    slug: 'coal-city-echo-demo',
    name: 'Coal City Echo (Synthetic Demo)',
    aliases: ['CCE'],
    bio: 'Synthetic Enugu highlife-rap and soul demo profile with two Grade C waves 35 days apart.',
    city: 'Enugu',
    country: 'NG',
    genres: ['Highlife-rap', 'Soul'],
    status: 'approved',
    verifiedIdentity: false,
    verifiedAccountOwnership: true,
    verifiedMetricSource: false,
    verifiedFinancials: false,
    isSynthetic: true,
    dataSource: 'synthetic-demo',
    syntheticNotice: SYNTHETIC_NOTICE,
    platformAccounts: [
      {
        id: '20000000-0000-4000-8000-000000000007',
        platform: 'spotify',
        externalId: 'SYNTH00000000000000006',
        handle: 'coal-city-echo-demo',
        url: 'https://example.com/synthetic/spotify/SYNTH00000000000000006',
        ownershipStatus: 'verified',
        isPrimary: true
      }
    ]
  }
];

function snap(
  id: string,
  artistId: string,
  metricKey: string,
  value: number,
  unit: string,
  observedAt: string,
  confidence: ConfidenceGrade = 'C',
  publicDisplay: PublicDisplayStatus = 'allowed'
): SyntheticSnapshotRecord {
  return {
    id,
    artistId,
    metricKey,
    value,
    unit,
    periodStart: null,
    periodEnd: observedAt,
    observedAt,
    capturedAt: observedAt,
    sourceId: 'synthetic_demo',
    sourceName: 'Synthetic Demo Export (Self-Reported Placeholder)',
    sourceUrl: null,
    method: 'synthetic',
    confidence,
    isEstimate: false,
    publicDisplay,
    derivativeScoreAllowed: true,
    note: SYNTHETIC_NOTICE,
    isSynthetic: true
  };
}

export const SYNTHETIC_SNAPSHOTS: readonly SyntheticSnapshotRecord[] = [
  // Koda Velo (Port Harcourt) — Wave 1 (Nov 20) & Wave 2 (Dec 18) -> 28 days apart, all 4 pillars
  snap('30000000-0000-4000-8000-000000000001', SYNTHETIC_ARTISTS[0]!.id, 'spotify_monthly_listeners', 42000, 'listeners', '2026-11-20T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000002', SYNTHETIC_ARTISTS[0]!.id, 'spotify_monthly_listeners', 56400, 'listeners', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000003', SYNTHETIC_ARTISTS[0]!.id, 'boomplay_plays', 118000, 'plays', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000004', SYNTHETIC_ARTISTS[0]!.id, 'follower_to_listener_ratio', 0.24, 'ratio', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000005', SYNTHETIC_ARTISTS[0]!.id, 'verified_platform_count', 3, 'platforms', '2026-12-18T12:00:00.000Z'),

  // Naira Ghost (Lagos) — Wave 1 (Nov 18) & Wave 2 (Dec 18) -> 30 days apart, all 4 pillars
  snap('30000000-0000-4000-8000-000000000011', SYNTHETIC_ARTISTS[1]!.id, 'spotify_monthly_listeners', 95000, 'listeners', '2026-11-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000012', SYNTHETIC_ARTISTS[1]!.id, 'spotify_monthly_listeners', 109500, 'listeners', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000013', SYNTHETIC_ARTISTS[1]!.id, 'audiomack_plays', 290000, 'plays', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000014', SYNTHETIC_ARTISTS[1]!.id, 'follower_to_listener_ratio', 0.19, 'ratio', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000015', SYNTHETIC_ARTISTS[1]!.id, 'verified_platform_count', 4, 'platforms', '2026-12-18T12:00:00.000Z'),

  // Zaria Pulse (Abuja) — Wave 1 ONLY (Dec 18) -> insufficient_data (<2 snapshots)
  snap('30000000-0000-4000-8000-000000000021', SYNTHETIC_ARTISTS[2]!.id, 'spotify_monthly_listeners', 28500, 'listeners', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000022', SYNTHETIC_ARTISTS[2]!.id, 'follower_to_listener_ratio', 0.21, 'ratio', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000023', SYNTHETIC_ARTISTS[2]!.id, 'verified_platform_count', 2, 'platforms', '2026-12-18T12:00:00.000Z'),

  // Edo Static (Benin City) — Audience depth only (35% coverage) -> insufficient_data (<60%)
  snap('30000000-0000-4000-8000-000000000031', SYNTHETIC_ARTISTS[3]!.id, 'spotify_monthly_listeners', 14200, 'listeners', '2026-12-18T12:00:00.000Z'),

  // Ibadan Tape (Ibadan) — Wave 1 (Nov 24) & Wave 2 (Dec 18) -> 24 days apart
  snap('30000000-0000-4000-8000-000000000041', SYNTHETIC_ARTISTS[4]!.id, 'spotify_monthly_listeners', 18000, 'listeners', '2026-11-24T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000042', SYNTHETIC_ARTISTS[4]!.id, 'spotify_monthly_listeners', 24100, 'listeners', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000043', SYNTHETIC_ARTISTS[4]!.id, 'follower_to_listener_ratio', 0.31, 'ratio', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000044', SYNTHETIC_ARTISTS[4]!.id, 'verified_platform_count', 2, 'platforms', '2026-12-18T12:00:00.000Z'),

  // Coal City Echo (Enugu) — Wave 1 (Nov 13) & Wave 2 (Dec 18) -> 35 days apart
  snap('30000000-0000-4000-8000-000000000051', SYNTHETIC_ARTISTS[5]!.id, 'spotify_monthly_listeners', 33000, 'listeners', '2026-11-13T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000052', SYNTHETIC_ARTISTS[5]!.id, 'spotify_monthly_listeners', 41800, 'listeners', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000053', SYNTHETIC_ARTISTS[5]!.id, 'boomplay_plays', 84000, 'plays', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000054', SYNTHETIC_ARTISTS[5]!.id, 'follower_to_listener_ratio', 0.27, 'ratio', '2026-12-18T12:00:00.000Z'),
  snap('30000000-0000-4000-8000-000000000055', SYNTHETIC_ARTISTS[5]!.id, 'verified_platform_count', 3, 'platforms', '2026-12-18T12:00:00.000Z')
];
