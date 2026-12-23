/**
 * PostgreSQL + Drizzle ORM schema implementing ALL 25 tables in docs/BLUEPRINT.md §7.1.
 * Kept 1:1 with apps/web/drizzle/0000_init.sql.
 */

import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn
} from 'drizzle-orm/pg-core';

// ============================================================================
// 1. CORE IDENTITY (5 tables)
// ============================================================================

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull().unique(),
    authProviderId: text('auth_provider_id').unique(),
    role: text('role').notNull().default('fan'), // 'fan' | 'artist' | 'reviewer' | 'admin'
    status: text('status').notNull().default('active'), // 'active' | 'suspended' | 'deleted'
    mfaEnabled: boolean('mfa_enabled').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true })
  },
  (table) => [index('idx_users_role_status').on(table.role, table.status)]
);

export const artists = pgTable(
  'artists',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    aliases: jsonb('aliases').$type<string[]>().notNull().default([]),
    bio: text('bio'),
    city: text('city'),
    country: text('country').notNull().default('NG'),
    genres: jsonb('genres').$type<string[]>().notNull().default([]),
    status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'hidden' | 'merged' | 'opted_out'
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    verifiedIdentity: boolean('verified_identity').notNull().default(false),
    isSynthetic: boolean('is_synthetic').notNull().default(false),
    mergedIntoId: uuid('merged_into_id').references((): AnyPgColumn => artists.id, {
      onDelete: 'set null'
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('idx_artists_status_city').on(table.status, table.city),
    index('idx_artists_merged_into_id').on(table.mergedIntoId)
  ]
);

export const artistMembers = pgTable(
  'artist_members',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    role: text('role').notNull().default('manager'), // 'owner' | 'manager' | 'label' | 'viewer'
    verifiedAt: timestamp('verified_at', { withTimezone: true })
  },
  (table) => [
    primaryKey({ name: 'pk_artist_members', columns: [table.userId, table.artistId] }),
    index('idx_artist_members_artist_id').on(table.artistId)
  ]
);

export const artistPlatformAccounts = pgTable(
  'artist_platform_accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    platform: text('platform').notNull(), // 'spotify' | 'youtube' | 'instagram' | 'tiktok' | 'boomplay' | 'audiomack' | 'apple_music'
    externalId: text('external_id').notNull(),
    handle: text('handle'),
    url: text('url').notNull(),
    ownershipStatus: text('ownership_status').notNull().default('unverified'), // 'unverified' | 'pending' | 'verified' | 'revoked'
    verifiedBy: uuid('verified_by').references(() => users.id, { onDelete: 'set null' }),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    // Entity resolution invariant (BLUEPRINT.md §7.2): one platform account maps to one artist
    uniqueIndex('uq_artist_platform_accounts_platform_external_id').on(
      table.platform,
      table.externalId
    ),
    index('idx_artist_platform_accounts_artist_id').on(table.artistId)
  ]
);

export const applications = pgTable(
  'applications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    artistName: text('artist_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone'),
    city: text('city'),
    genre: text('genre'),
    spotifyUrl: text('spotify_url').notNull(),
    spotifyId: text('spotify_id').notNull(),
    monthlyListeners: integer('monthly_listeners'),
    socials: jsonb('socials').$type<Record<string, string>>().notNull().default({}),
    bio: text('bio'),
    consent: boolean('consent').notNull().default(false),
    consentVersion: text('consent_version').notNull().default('ndpa-2026-v1'),
    evidenceStatus: text('evidence_status').notNull().default('none'), // 'none' | 'submitted' | 'verified' | 'rejected'
    status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
    reviewerId: uuid('reviewer_id').references(() => users.id, { onDelete: 'set null' }),
    decisionReason: text('decision_reason'),
    adminNote: text('admin_note'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    artistId: uuid('artist_id').references(() => artists.id, { onDelete: 'set null' }),
    retentionUntil: timestamp('retention_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('idx_applications_status_created').on(table.status, table.createdAt),
    index('idx_applications_spotify_id').on(table.spotifyId)
  ]
);

// ============================================================================
// 2. METRICS AND EVIDENCE (6 tables)
// ============================================================================

export const metricSources = pgTable('metric_sources', {
  id: uuid('id').defaultRandom().primaryKey(),
  key: text('key').notNull().unique(),
  name: text('name').notNull(),
  type: text('type').notNull(), // 'official_api' | 'licensed_provider' | 'artist_evidence' | 'first_party' | 'synthetic_demo'
  licenceStatus: text('licence_status').notNull(), // 'granted' | 'negotiating' | 'restricted' | 'artist_consented' | 'demo_only'
  termsUrl: text('terms_url'),
  reliabilityTier: text('reliability_tier').notNull(), // 'A' | 'B' | 'C' | 'D'
  publicDisplayAllowed: boolean('public_display_allowed').notNull().default(false),
  derivativeScoreAllowed: boolean('derivative_score_allowed').notNull().default(false),
  storageDays: integer('storage_days'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const metricDefinitions = pgTable('metric_definitions', {
  id: uuid('id').defaultRandom().primaryKey(),
  key: text('key').notNull().unique(),
  label: text('label').notNull(),
  unit: text('unit').notNull(),
  platform: text('platform').notNull(),
  pillar: text('pillar').notNull().default('context'),
  description: text('description').notNull(),
  whatItIsNot: text('what_it_is_not').notNull().default(''),
  direction: text('direction').notNull().default('higher_is_better'),
  aggregation: text('aggregation').notNull().default('latest'),
  freshnessHours: integer('freshness_hours').notNull().default(168),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const ingestionRuns = pgTable(
  'ingestion_runs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    provider: text('provider').notNull(),
    status: text('status').notNull().default('running'), // 'running' | 'succeeded' | 'failed' | 'partial'
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    rowsRead: integer('rows_read').notNull().default(0),
    rowsWritten: integer('rows_written').notNull().default(0),
    error: text('error'),
    idempotencyKey: text('idempotency_key').notNull().unique()
  },
  (table) => [index('idx_ingestion_runs_provider_started').on(table.provider, table.startedAt)]
);

/**
 * Append-only, immutable metric observations (BLUEPRINT.md §7.1 & §7.6).
 * Corrections MUST insert a new row referencing `supersedes_id`; rows are never updated in place.
 */
export const metricSnapshots = pgTable(
  'metric_snapshots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    platformAccountId: uuid('platform_account_id').references(() => artistPlatformAccounts.id, {
      onDelete: 'set null'
    }),
    metricKey: text('metric_key')
      .notNull()
      .references(() => metricDefinitions.key, { onDelete: 'restrict' }),
    value: doublePrecision('value').notNull(),
    unit: text('unit').notNull(),
    periodStart: timestamp('period_start', { withTimezone: true }),
    periodEnd: timestamp('period_end', { withTimezone: true }),
    observedAt: timestamp('observed_at', { withTimezone: true }).notNull(),
    capturedAt: timestamp('captured_at', { withTimezone: true }).notNull().defaultNow(),
    sourceId: uuid('source_id')
      .notNull()
      .references(() => metricSources.id, { onDelete: 'restrict' }),
    sourceUrl: text('source_url'),
    method: text('method').notNull().default('manual_evidence'), // 'api' | 'provider' | 'manual_evidence' | 'statement' | 'synthetic'
    confidence: text('confidence').notNull(), // 'A' | 'B' | 'C' | 'D'
    isEstimate: boolean('is_estimate').notNull().default(false),
    publicDisplay: text('public_display').notNull().default('restricted'), // 'allowed' | 'restricted'
    rawPayloadRef: text('raw_payload_ref'),
    ingestionRunId: uuid('ingestion_run_id').references(() => ingestionRuns.id, {
      onDelete: 'set null'
    }),
    supersedesId: uuid('supersedes_id').references((): AnyPgColumn => metricSnapshots.id, {
      onDelete: 'restrict'
    })
  },
  (table) => [
    index('idx_metric_snapshots_artist_metric_observed').on(
      table.artistId,
      table.metricKey,
      table.observedAt
    ),
    index('idx_metric_snapshots_source_id').on(table.sourceId),
    index('idx_metric_snapshots_supersedes_id').on(table.supersedesId)
  ]
);

export const evidenceFiles = pgTable(
  'evidence_files',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    artistId: uuid('artist_id').references(() => artists.id, { onDelete: 'cascade' }),
    applicationId: uuid('application_id').references(() => applications.id, {
      onDelete: 'set null'
    }),
    type: text('type').notNull(),
    storageKey: text('storage_key').notNull().unique(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    checksum: text('checksum').notNull(),
    uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected' | 'expired'
    retentionUntil: timestamp('retention_until', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('idx_evidence_files_artist_status').on(table.artistId, table.status),
    index('idx_evidence_files_retention').on(table.retentionUntil)
  ]
);

export const dataQualityIssues = pgTable(
  'data_quality_issues',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    metricKey: text('metric_key').notNull(),
    issueType: text('issue_type').notNull(), // 'anomaly_spike' | 'stale_data' | 'source_mismatch' | 'missing_coverage' | 'identity_ambiguous'
    severity: text('severity').notNull().default('medium'), // 'low' | 'medium' | 'high' | 'critical'
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
    status: text('status').notNull().default('open'), // 'open' | 'acknowledged' | 'resolved' | 'dismissed'
    resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true })
  },
  (table) => [
    index('idx_data_quality_issues_status_severity').on(table.status, table.severity),
    index('idx_data_quality_issues_artist_id').on(table.artistId)
  ]
);

// ============================================================================
// 3. SCORES AND COMMERCIAL VIEWS (4 tables)
// ============================================================================

export const scoreModels = pgTable('score_models', {
  id: uuid('id').defaultRandom().primaryKey(),
  version: text('version').notNull().unique(),
  weightsJson: jsonb('weights_json').$type<Record<string, number>>().notNull(),
  cohortRule: text('cohort_rule').notNull(),
  minCoverage: doublePrecision('min_coverage').notNull().default(0.6),
  isActive: boolean('is_active').notNull().default(false),
  changelog: text('changelog').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const artistScores = pgTable(
  'artist_scores',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    modelId: uuid('model_id')
      .notNull()
      .references(() => scoreModels.id, { onDelete: 'restrict' }),
    score: doublePrecision('score'),
    band: text('band'),
    coverage: doublePrecision('coverage').notNull(),
    confidence: text('confidence').notNull(), // 'A' | 'B' | 'C' | 'D'
    status: text('status').notNull(), // 'verified' | 'provisional' | 'insufficient_data' | 'opted_out'
    isSelfReported: boolean('is_self_reported').notNull().default(false),
    leaderboardEligible: boolean('leaderboard_eligible').notNull().default(false),
    asOf: timestamp('as_of', { withTimezone: true }).notNull(),
    breakdownJson: jsonb('breakdown_json').$type<Record<string, unknown>>().notNull().default({}),
    computedAt: timestamp('computed_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('idx_artist_scores_artist_as_of').on(table.artistId, table.asOf),
    index('idx_artist_scores_model_status').on(table.modelId, table.status)
  ]
);

export const commercialValuations = pgTable(
  'commercial_valuations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    currency: text('currency').notNull().default('NGN'),
    rangeLow: bigint('range_low', { mode: 'number' }).notNull(), // integer minor units per §8.1
    rangeHigh: bigint('range_high', { mode: 'number' }).notNull(),
    method: text('method').notNull(), // 'dcf' | 'market_comparables' | 'cost_floor'
    assumptionsJson: jsonb('assumptions_json')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    evidenceRefs: jsonb('evidence_refs').$type<string[]>().notNull().default([]),
    reviewer: uuid('reviewer').references(() => users.id, { onDelete: 'set null' }),
    status: text('status').notNull().default('draft'), // 'draft' | 'reviewed' | 'private_published' | 'archived'
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('idx_commercial_valuations_artist_id').on(table.artistId)]
);

export const corrections = pgTable(
  'corrections',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    metricKey: text('metric_key').notNull(),
    claim: text('claim').notNull(),
    evidenceFileId: uuid('evidence_file_id').references(() => evidenceFiles.id, {
      onDelete: 'set null'
    }),
    status: text('status').notNull().default('open'), // 'open' | 'under_review' | 'accepted' | 'rejected' | 'appealed'
    resolution: text('resolution'),
    resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true })
  },
  (table) => [
    index('idx_corrections_artist_status').on(table.artistId, table.status)
  ]
);

// ============================================================================
// 4. FANS AND GAMIFICATION (6 tables — schema ready; activated Phase 4 after DPIA)
// ============================================================================

export const fanProfiles = pgTable('fan_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  level: integer('level').notNull().default(1),
  xp: integer('xp').notNull().default(0),
  privacyJson: jsonb('privacy_json')
    .$type<Record<string, unknown>>()
    .notNull()
    .default({ publicProfile: false, showWatchlist: false }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const watchlists = pgTable(
  'watchlists',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    primaryKey({ name: 'pk_watchlists', columns: [table.userId, table.artistId] }),
    index('idx_watchlists_artist_id').on(table.artistId)
  ]
);

export const fanActions = pgTable(
  'fan_actions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    actionType: text('action_type').notNull(),
    artistId: uuid('artist_id').references(() => artists.id, { onDelete: 'set null' }),
    points: integer('points').notNull().default(0),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('idx_fan_actions_user_created').on(table.userId, table.createdAt)]
);

export const achievements = pgTable('achievements', {
  id: uuid('id').defaultRandom().primaryKey(),
  key: text('key').notNull().unique(),
  name: text('name').notNull(),
  criteriaJson: jsonb('criteria_json').$type<Record<string, unknown>>().notNull().default({}),
  points: integer('points').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const userAchievements = pgTable(
  'user_achievements',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    achievementId: uuid('achievement_id')
      .notNull()
      .references(() => achievements.id, { onDelete: 'cascade' }),
    earnedAt: timestamp('earned_at', { withTimezone: true }).notNull().defaultNow(),
    sourceActionId: uuid('source_action_id').references(() => fanActions.id, {
      onDelete: 'set null'
    })
  },
  (table) => [
    primaryKey({
      name: 'pk_user_achievements',
      columns: [table.userId, table.achievementId]
    })
  ]
);

export const leaderboardSnapshots = pgTable(
  'leaderboard_snapshots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    period: text('period').notNull(), // 'weekly' | 'monthly' | 'rolling'
    cohort: text('cohort').notNull(),
    modelId: uuid('model_id')
      .notNull()
      .references(() => scoreModels.id, { onDelete: 'restrict' }),
    generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
    rowsJson: jsonb('rows_json').$type<unknown[]>().notNull().default([])
  },
  (table) => [
    index('idx_leaderboard_snapshots_cohort_period').on(
      table.cohort,
      table.period,
      table.generatedAt
    )
  ]
);

// ============================================================================
// 5. TRUST AND OPERATIONS (4 tables)
// ============================================================================

/**
 * Append-only admin & governance audit trail (BLUEPRINT.md §7.1 & §11.2).
 */
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    beforeJson: jsonb('before_json').$type<Record<string, unknown> | null>(),
    afterJson: jsonb('after_json').$type<Record<string, unknown> | null>(),
    ipHash: text('ip_hash'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('idx_audit_logs_entity').on(table.entityType, table.entityId),
    index('idx_audit_logs_actor_created').on(table.actorUserId, table.createdAt)
  ]
);

export const consents = pgTable(
  'consents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    subjectEmailHash: text('subject_email_hash'),
    purpose: text('purpose').notNull(),
    version: text('version').notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull().defaultNow(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    ipHash: text('ip_hash')
  },
  (table) => [index('idx_consents_user_purpose').on(table.userId, table.purpose)]
);

export const outbox = pgTable(
  'outbox',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    type: text('type').notNull(),
    payloadJson: jsonb('payload_json').$type<Record<string, unknown>>().notNull().default({}),
    status: text('status').notNull().default('pending'), // 'pending' | 'processing' | 'completed' | 'failed' | 'dead_letter'
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    lastError: text('last_error'),
    idempotencyKey: text('idempotency_key').unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true })
  },
  (table) => [index('idx_outbox_status_next_attempt').on(table.status, table.nextAttemptAt)]
);

export const featureFlags = pgTable('feature_flags', {
  key: text('key').primaryKey(),
  enabled: boolean('enabled').notNull().default(false),
  cohort: text('cohort').notNull().default('all'),
  description: text('description').notNull().default(''),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});
