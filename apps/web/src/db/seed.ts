/**
 * Idempotent PostgreSQL seed script for Phase 2 staging & local development.
 *
 * Seeds ONLY clearly-labelled synthetic demo artists (`is_synthetic = true`),
 * canonical `metric_definitions`, `metric_sources`, `ug-signal-v1.0` in `score_models`,
 * and `feature_flags` with `provisional_public_score: false` until Gate 2 sign-off.
 */

import { eq } from 'drizzle-orm';
import { closeDb, getDb } from './index.ts';
import {
  artistPlatformAccounts,
  artists,
  featureFlags,
  metricDefinitions,
  metricSnapshots,
  metricSources,
  scoreModels
} from './schema.ts';
import { UG_SIGNAL_MODEL_V1 } from '../lib/signal-score.ts';
import {
  DATA_SOURCES_CATALOG,
  METRIC_DEFINITIONS_CATALOG,
  SYNTHETIC_ARTISTS,
  SYNTHETIC_SNAPSHOTS
} from '../lib/synthetic-data.ts';

export async function runSeed(): Promise<void> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL must be set to run db:seed.');
  }

  // 1. Seed metric_sources
  for (const src of DATA_SOURCES_CATALOG) {
    await db
      .insert(metricSources)
      .values({
        key: src.key,
        name: src.name,
        type: src.type,
        licenceStatus: src.licenceStatus,
        termsUrl: src.termsUrl,
        reliabilityTier: src.reliabilityTier,
        publicDisplayAllowed: src.publicDisplayAllowed,
        derivativeScoreAllowed: src.derivativeScoreAllowed,
        storageDays: src.storageDays
      })
      .onConflictDoNothing({ target: metricSources.key });
  }

  const syntheticSourceRows = await db
    .select({ id: metricSources.id })
    .from(metricSources)
    .where(eq(metricSources.key, 'synthetic_demo'))
    .limit(1);
  const syntheticSourceId = syntheticSourceRows[0]?.id;
  if (!syntheticSourceId) {
    throw new Error('Failed to resolve synthetic_demo source ID.');
  }

  // 2. Seed metric_definitions
  for (const def of METRIC_DEFINITIONS_CATALOG) {
    await db
      .insert(metricDefinitions)
      .values({
        key: def.key,
        label: def.label,
        unit: def.unit,
        platform: def.platform,
        pillar: def.pillar,
        description: def.description,
        whatItIsNot: def.whatItIsNot,
        direction: def.direction,
        aggregation: def.aggregation,
        freshnessHours: def.freshnessHours,
        isPublic: def.isPublic
      })
      .onConflictDoNothing({ target: metricDefinitions.key });
  }

  // 3. Seed UG Signal Score v1.0 in score_models
  await db
    .insert(scoreModels)
    .values({
      version: UG_SIGNAL_MODEL_V1.version,
      weightsJson: { ...UG_SIGNAL_MODEL_V1.weights },
      cohortRule: UG_SIGNAL_MODEL_V1.cohortRule,
      minCoverage: UG_SIGNAL_MODEL_V1.minCoverage,
      isActive: true,
      changelog:
        'Initial UG Signal Score v1.0: 35% audience depth, 25% engagement quality, 25% momentum (>=21d), 15% discovery breadth, 60% coverage floor, Launch Choice B provisional rules.'
    })
    .onConflictDoNothing({ target: scoreModels.version });

  // 4. Seed feature_flags (provisional_public_score MUST start false until Gate 2)
  const initialFlags = [
    {
      key: 'provisional_public_score',
      enabled: false,
      cohort: 'all',
      description:
        'Launch Choice B gate: keeps Grade C provisional scores hidden publicly until Gate 2 sign-off.'
    },
    {
      key: 'licensed_provider_ingestion',
      enabled: false,
      cohort: 'all',
      description:
        'Phase 5 gate: activates LicensedProviderAdapter only after written public-display & derivative licence.'
    },
    {
      key: 'fan_accounts_enabled',
      enabled: false,
      cohort: 'all',
      description: 'Phase 4 gate: enables fan accounts & watchlists only after DPIA sign-off.'
    }
  ];

  for (const flag of initialFlags) {
    await db
      .insert(featureFlags)
      .values(flag)
      .onConflictDoNothing({ target: featureFlags.key });
  }

  // 5. Seed clearly-labelled synthetic Nigerian underground demo artists & snapshots
  for (const artist of SYNTHETIC_ARTISTS) {
    await db
      .insert(artists)
      .values({
        id: artist.id,
        slug: artist.slug,
        name: artist.name,
        aliases: artist.aliases,
        bio: artist.bio,
        city: artist.city,
        country: artist.country,
        genres: artist.genres,
        status: artist.status,
        verifiedIdentity: artist.verifiedIdentity,
        isSynthetic: true
      })
      .onConflictDoNothing({ target: artists.slug });

    for (const acc of artist.platformAccounts) {
      await db
        .insert(artistPlatformAccounts)
        .values({
          id: acc.id,
          artistId: artist.id,
          platform: acc.platform,
          externalId: acc.externalId,
          handle: acc.handle,
          url: acc.url,
          ownershipStatus: acc.ownershipStatus,
          isPrimary: acc.isPrimary
        })
        .onConflictDoNothing();
    }
  }

  for (const snapshot of SYNTHETIC_SNAPSHOTS) {
    await db
      .insert(metricSnapshots)
      .values({
        id: snapshot.id,
        artistId: snapshot.artistId,
        metricKey: snapshot.metricKey,
        value: snapshot.value,
        unit: snapshot.unit,
        periodStart: snapshot.periodStart ? new Date(snapshot.periodStart) : null,
        periodEnd: snapshot.periodEnd ? new Date(snapshot.periodEnd) : null,
        observedAt: new Date(snapshot.observedAt),
        capturedAt: new Date(snapshot.capturedAt),
        sourceId: syntheticSourceId,
        sourceUrl: snapshot.sourceUrl,
        method: snapshot.method,
        confidence: snapshot.confidence,
        isEstimate: snapshot.isEstimate,
        publicDisplay: snapshot.publicDisplay
      })
      .onConflictDoNothing({ target: metricSnapshots.id });
  }
}

// Run when executed directly via `npm run db:seed`
const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'));

if (isDirectExecution) {
  runSeed()
    .then(async () => {
      console.log('[ug-market] Seed complete (synthetic demo fixtures + ug-signal-v1.0 + feature flags).');
      await closeDb();
    })
    .catch(async (err: unknown) => {
      console.error('[ug-market] Seed failed:', err instanceof Error ? err.message : String(err));
      await closeDb();
      process.exit(1);
    });
}
