/**
 * Unified Phase 2 Data Service backing SSR pages and `/api/v1/*` Route Handlers.
 *
 * - When `DATABASE_URL` is configured: reads/writes PostgreSQL via Drizzle ORM.
 * - When `DATABASE_URL` is unset (local preview / CI build): gracefully falls back
 *   to clearly-labelled synthetic Nigerian underground demo fixtures (`isSynthetic: true`)
 *   and an ephemeral in-memory queue.
 */

import { createHash, randomUUID } from 'node:crypto';
import { and, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import {
  applications,
  artistMembers,
  artistPlatformAccounts,
  artists,
  consents,
  corrections,
  evidenceFiles,
  featureFlags,
  metricDefinitions,
  metricSnapshots,
  metricSources,
  outbox
} from '../db/schema.ts';
import { ManualEvidenceAdapter } from './adapters/manual-evidence.ts';
import type { ConfidenceGrade, PublicDisplayStatus, SnapshotMethod } from './adapters/types.ts';
import { writeAuditLog } from './audit.ts';
import {
  applyPublicScoreGate,
  computeCohortSignalScores,
  type ScoreSnapshotInput,
  type SignalScoreResult
} from './signal-score.ts';
import {
  DATA_SOURCES_CATALOG,
  METRIC_DEFINITIONS_CATALOG,
  SYNTHETIC_ARTISTS,
  SYNTHETIC_NOTICE,
  SYNTHETIC_SNAPSHOTS,
  type DataSourceSeed,
  type MetricDefinitionSeed
} from './synthetic-data.ts';
import { sanitizePlainText, slugifyArtistName, type ValidatedClaimSubmission } from './validation.ts';

export interface PublicMetricReceipt {
  id: string;
  key: string;
  label: string;
  value: number;
  unit: string;
  periodStart: string | null;
  periodEnd: string | null;
  observedAt: string;
  capturedAt: string;
  source: string;
  sourceKey: string;
  sourceUrl: string | null;
  method: SnapshotMethod;
  confidence: ConfidenceGrade;
  isEstimate: boolean;
  publicDisplay: PublicDisplayStatus;
  whatItIsNot: string;
  note: string | null;
}

export interface PublicArtistSummary {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  bio: string | null;
  city: string | null;
  country: string;
  genres: string[];
  status: string;
  isSynthetic: boolean;
  dataSource: 'postgres' | 'synthetic-demo';
  syntheticNotice: string | null;
  verification: {
    identity: boolean;
    accountOwnership: boolean;
    metricSource: boolean;
    financials: boolean;
  };
  platformAccounts: Array<{
    platform: string;
    externalId: string;
    handle: string | null;
    url: string;
    ownershipStatus: string;
  }>;
  signal: SignalScoreResult;
  metrics: PublicMetricReceipt[];
  latestObservedAt: string | null;
}

export interface ApplicationQueueItem {
  id: string;
  artistName: string;
  city: string | null;
  genre: string | null;
  spotifyUrl: string;
  spotifyId: string;
  monthlyListeners: number | null;
  evidenceStatus: string;
  status: 'pending' | 'approved' | 'rejected';
  decisionReason: string | null;
  adminNote: string | null;
  consentVersion: string;
  artistId: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

// Ephemeral fallback store used only when DATABASE_URL is unset
interface FallbackState {
  applications: ApplicationQueueItem[];
  corrections: Array<{
    id: string;
    artistId: string;
    metricKey: string;
    claim: string;
    status: string;
    createdAt: string;
  }>;
  idempotencyClaims: Map<string, ApplicationQueueItem>;
}

const fallbackStore: FallbackState = {
  applications: [],
  corrections: [],
  idempotencyClaims: new Map()
};

function hashEmail(email: string): string {
  const salt = process.env.IP_HASH_SALT?.trim() || 'ug-market-email-salt';
  return createHash('sha256').update(`${salt}:${email.toLowerCase().trim()}`).digest('hex');
}

export async function isProvisionalPublicScoreEnabled(): Promise<boolean> {
  const db = getDb();
  if (db) {
    const rows = await db
      .select({ enabled: featureFlags.enabled })
      .from(featureFlags)
      .where(eq(featureFlags.key, 'provisional_public_score'))
      .limit(1);
    if (rows[0]) return rows[0].enabled;
  }
  return process.env.PROVISIONAL_PUBLIC_SCORE === 'true';
}

/**
 * Checks whether a user is an authorized member of an artist profile in `artist_members`.
 * Fails closed (`false`) when PostgreSQL is unavailable or no membership row exists.
 */
export async function isUserArtistMember(userId: string, artistId: string): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  if (!userId.trim() || !artistId.trim()) return false;

  const rows = await db
    .select({ userId: artistMembers.userId })
    .from(artistMembers)
    .where(and(eq(artistMembers.userId, userId), eq(artistMembers.artistId, artistId)))
    .limit(1);

  return rows.length > 0;
}

export async function getMetricDefinitions(): Promise<MetricDefinitionSeed[]> {
  const db = getDb();
  if (!db) {
    return [...METRIC_DEFINITIONS_CATALOG];
  }

  const rows = await db
    .select()
    .from(metricDefinitions)
    .where(eq(metricDefinitions.isPublic, true));

  if (rows.length === 0) {
    return [...METRIC_DEFINITIONS_CATALOG];
  }

  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    unit: r.unit,
    platform: r.platform,
    pillar: r.pillar as MetricDefinitionSeed['pillar'],
    description: r.description,
    whatItIsNot: r.whatItIsNot,
    direction: r.direction as MetricDefinitionSeed['direction'],
    aggregation: r.aggregation as MetricDefinitionSeed['aggregation'],
    freshnessHours: r.freshnessHours,
    isPublic: r.isPublic
  }));
}

export async function getDataSources(): Promise<DataSourceSeed[]> {
  const db = getDb();
  if (!db) {
    return [...DATA_SOURCES_CATALOG];
  }

  const rows = await db.select().from(metricSources);
  if (rows.length === 0) {
    return [...DATA_SOURCES_CATALOG];
  }

  return rows.map((r) => ({
    key: r.key,
    name: r.name,
    type: r.type as DataSourceSeed['type'],
    licenceStatus: r.licenceStatus as DataSourceSeed['licenceStatus'],
    termsUrl: r.termsUrl,
    reliabilityTier: r.reliabilityTier as ConfidenceGrade,
    publicDisplayAllowed: r.publicDisplayAllowed,
    derivativeScoreAllowed: r.derivativeScoreAllowed,
    storageDays: r.storageDays,
    notes:
      DATA_SOURCES_CATALOG.find((c) => c.key === r.key)?.notes ??
      `Reliability tier ${r.reliabilityTier}; public display ${r.publicDisplayAllowed ? 'allowed' : 'restricted'}.`
  }));
}

async function loadAllPublicArtists(): Promise<{
  artists: PublicArtistSummary[];
  mode: 'postgres' | 'synthetic-fallback';
}> {
  const provisionalEnabled = await isProvisionalPublicScoreEnabled();
  const defs = await getMetricDefinitions();
  const defByKey = new Map(defs.map((d) => [d.key, d]));

  const db = getDb();
  if (!db) {
    const scoreMap = computeCohortSignalScores(
      SYNTHETIC_ARTISTS.map((a) => ({ artistId: a.id, optedOut: false })),
      SYNTHETIC_SNAPSHOTS
    );

    const summaries: PublicArtistSummary[] = SYNTHETIC_ARTISTS.map((artist) => {
      const artistSnaps = SYNTHETIC_SNAPSHOTS.filter((s) => s.artistId === artist.id).sort(
        (a, b) => Date.parse(b.observedAt) - Date.parse(a.observedAt)
      );

      const latestByKey = new Map<string, (typeof artistSnaps)[number]>();
      for (const s of artistSnaps) {
        if (!latestByKey.has(s.metricKey)) {
          latestByKey.set(s.metricKey, s);
        }
      }

      const receipts: PublicMetricReceipt[] = [...latestByKey.values()].map((s) => {
        const def = defByKey.get(s.metricKey);
        return {
          id: s.id,
          key: s.metricKey,
          label: def?.label ?? s.metricKey,
          value: s.value,
          unit: s.unit,
          periodStart: s.periodStart,
          periodEnd: s.periodEnd,
          observedAt: s.observedAt,
          capturedAt: s.capturedAt,
          source: s.sourceName,
          sourceKey: s.sourceId,
          sourceUrl: s.sourceUrl,
          method: s.method,
          confidence: s.confidence,
          isEstimate: s.isEstimate,
          publicDisplay: s.publicDisplay,
          whatItIsNot: def?.whatItIsNot ?? '',
          note: s.note
        };
      });

      const rawSignal = scoreMap.get(artist.id)!;
      const gatedSignal = applyPublicScoreGate(rawSignal, {
        provisionalPublicScoreEnabled: provisionalEnabled
      });

      return {
        id: artist.id,
        slug: artist.slug,
        name: artist.name,
        aliases: artist.aliases,
        bio: artist.bio,
        city: artist.city,
        country: artist.country,
        genres: artist.genres,
        status: artist.status,
        isSynthetic: true,
        dataSource: 'synthetic-demo',
        syntheticNotice: SYNTHETIC_NOTICE,
        verification: {
          identity: artist.verifiedIdentity,
          accountOwnership: artist.verifiedAccountOwnership,
          metricSource: artist.verifiedMetricSource,
          financials: artist.verifiedFinancials
        },
        platformAccounts: artist.platformAccounts.map((acc) => ({
          platform: acc.platform,
          externalId: acc.externalId,
          handle: acc.handle,
          url: acc.url,
          ownershipStatus: acc.ownershipStatus
        })),
        signal: gatedSignal,
        metrics: receipts,
        latestObservedAt: artistSnaps[0]?.observedAt ?? null
      };
    });

    return { artists: summaries, mode: 'synthetic-fallback' };
  }

  // PostgreSQL path — include opted_out so opted-out artists stay visible unranked (BLUEPRINT.md §9.3)
  const artistRows = await db
    .select()
    .from(artists)
    .where(inArray(artists.status, ['approved', 'opted_out']));

  if (artistRows.length === 0) {
    return { artists: [], mode: 'postgres' };
  }

  const [accountRows, sourceRows, snapshotRows] = await Promise.all([
    db.select().from(artistPlatformAccounts),
    db.select().from(metricSources),
    db.select().from(metricSnapshots).orderBy(desc(metricSnapshots.observedAt))
  ]);

  const sourceById = new Map(sourceRows.map((s) => [s.id, s]));
  const supersededIds = new Set(
    snapshotRows.map((s) => s.supersedesId).filter((id): id is string => Boolean(id))
  );

  const scoreInputs: ScoreSnapshotInput[] = snapshotRows
    .filter((s) => !supersededIds.has(s.id))
    .map((s) => {
      const src = sourceById.get(s.sourceId);
      return {
        id: s.id,
        artistId: s.artistId,
        metricKey: s.metricKey,
        value: s.value,
        observedAt: s.observedAt.toISOString(),
        sourceId: s.sourceId,
        confidence: s.confidence as ConfidenceGrade,
        publicDisplay:
          s.publicDisplay === 'allowed' && src?.publicDisplayAllowed !== false
            ? 'allowed'
            : 'restricted',
        derivativeScoreAllowed: src?.derivativeScoreAllowed ?? false,
        supersedesId: s.supersedesId
      };
    });

  const scoreMap = computeCohortSignalScores(
    artistRows.map((a) => ({ artistId: a.id, optedOut: a.status === 'opted_out' })),
    scoreInputs
  );

  const summaries: PublicArtistSummary[] = artistRows.map((artist) => {
    const accounts = accountRows.filter((acc) => acc.artistId === artist.id);
    const activeSnaps = snapshotRows.filter(
      (s) =>
        s.artistId === artist.id &&
        !supersededIds.has(s.id) &&
        s.publicDisplay === 'allowed' &&
        sourceById.get(s.sourceId)?.publicDisplayAllowed !== false
    );

    const latestByKey = new Map<string, (typeof activeSnaps)[number]>();
    for (const s of activeSnaps) {
      if (!latestByKey.has(s.metricKey)) {
        latestByKey.set(s.metricKey, s);
      }
    }

    const receipts: PublicMetricReceipt[] = [...latestByKey.values()].map((s) => {
      const def = defByKey.get(s.metricKey);
      const src = sourceById.get(s.sourceId);
      return {
        id: s.id,
        key: s.metricKey,
        label: def?.label ?? s.metricKey,
        value: s.value,
        unit: s.unit,
        periodStart: s.periodStart ? s.periodStart.toISOString() : null,
        periodEnd: s.periodEnd ? s.periodEnd.toISOString() : null,
        observedAt: s.observedAt.toISOString(),
        capturedAt: s.capturedAt.toISOString(),
        source: src?.name ?? 'Unknown source',
        sourceKey: src?.key ?? s.sourceId,
        sourceUrl: s.sourceUrl,
        method: s.method as SnapshotMethod,
        confidence: s.confidence as ConfidenceGrade,
        isEstimate: s.isEstimate,
        publicDisplay: s.publicDisplay as PublicDisplayStatus,
        whatItIsNot: def?.whatItIsNot ?? '',
        note:
          s.confidence === 'C'
            ? 'Self-reported artist evidence reviewed by UG MARKET.'
            : null
      };
    });

    const hasVerifiedAccount = accounts.some((acc) => acc.ownershipStatus === 'verified');
    const hasVerifiedMetricSource = activeSnaps.some(
      (s) => s.confidence === 'A' || s.confidence === 'B'
    );

    const rawSignal = scoreMap.get(artist.id)!;
    const gatedSignal = applyPublicScoreGate(rawSignal, {
      provisionalPublicScoreEnabled: provisionalEnabled
    });

    return {
      id: artist.id,
      slug: artist.slug,
      name: artist.name,
      aliases: artist.aliases ?? [],
      bio: artist.bio,
      city: artist.city,
      country: artist.country,
      genres: artist.genres ?? [],
      status: artist.status,
      isSynthetic: artist.isSynthetic,
      dataSource: artist.isSynthetic ? 'synthetic-demo' : 'postgres',
      syntheticNotice: artist.isSynthetic ? SYNTHETIC_NOTICE : null,
      verification: {
        identity: artist.verifiedIdentity,
        accountOwnership: hasVerifiedAccount,
        metricSource: hasVerifiedMetricSource,
        financials: false
      },
      platformAccounts: accounts.map((acc) => ({
        platform: acc.platform,
        externalId: acc.externalId,
        handle: acc.handle,
        url: acc.url,
        ownershipStatus: acc.ownershipStatus
      })),
      signal: gatedSignal,
      metrics: receipts,
      latestObservedAt: activeSnaps[0]?.observedAt.toISOString() ?? null
    };
  });

  return { artists: summaries, mode: 'postgres' };
}

export async function listPublicArtists(filters: {
  city?: string | null;
  genre?: string | null;
  band?: string | null;
  sort?: string | null;
  cursor?: string | null;
  limit: number;
}): Promise<{
  items: PublicArtistSummary[];
  nextCursor: string | null;
  total: number;
  mode: 'postgres' | 'synthetic-fallback';
}> {
  const { artists: all, mode } = await loadAllPublicArtists();

  let filtered = all;
  if (filters.city) {
    const targetCity = filters.city.trim().toLowerCase();
    filtered = filtered.filter((a) => (a.city ?? '').toLowerCase() === targetCity);
  }
  if (filters.genre) {
    const targetGenre = filters.genre.trim().toLowerCase();
    filtered = filtered.filter((a) =>
      a.genres.some((g) => g.toLowerCase().includes(targetGenre))
    );
  }
  if (filters.band) {
    const targetBand = filters.band.trim().toLowerCase();
    filtered = filtered.filter((a) => (a.signal.band ?? '').toLowerCase() === targetBand);
  }

  const sortMode = filters.sort ?? 'name';
  filtered = [...filtered].sort((a, b) => {
    if (sortMode === 'score') {
      const aScore = a.signal.score ?? -1;
      const bScore = b.signal.score ?? -1;
      if (bScore !== aScore) return bScore - aScore;
    } else if (sortMode === 'coverage') {
      if (b.signal.coverage !== a.signal.coverage) {
        return b.signal.coverage - a.signal.coverage;
      }
    }
    return a.name.localeCompare(b.name);
  });

  const total = filtered.length;
  let startIndex = 0;
  if (filters.cursor) {
    const idx = filtered.findIndex((a) => a.slug === filters.cursor);
    if (idx !== -1) startIndex = idx + 1;
  }

  const slice = filtered.slice(startIndex, startIndex + filters.limit);
  const nextCursor =
    startIndex + filters.limit < filtered.length ? (slice[slice.length - 1]?.slug ?? null) : null;

  return { items: slice, nextCursor, total, mode };
}

export async function getPublicArtistBySlug(slug: string): Promise<{
  artist: PublicArtistSummary | null;
  mode: 'postgres' | 'synthetic-fallback';
}> {
  const cleanSlug = slug.trim().toLowerCase();
  const { artists: all, mode } = await loadAllPublicArtists();
  const match = all.find((a) => a.slug.toLowerCase() === cleanSlug) ?? null;
  return { artist: match, mode };
}

export async function getArtistMetricHistory(
  slug: string,
  query: { metric?: string | null; from?: string | null; to?: string | null }
): Promise<{
  found: boolean;
  artistSlug: string;
  metric: string | null;
  points: Array<{
    id: string;
    metricKey: string;
    value: number;
    unit: string;
    observedAt: string;
    confidence: ConfidenceGrade;
    source: string;
    publicDisplay: PublicDisplayStatus;
    isEstimate: boolean;
  }>;
}> {
  const { artist, mode } = await getPublicArtistBySlug(slug);
  if (!artist) {
    return { found: false, artistSlug: slug, metric: query.metric ?? null, points: [] };
  }

  const fromMs = query.from ? Date.parse(query.from) : null;
  const toMs = query.to ? Date.parse(query.to) : null;

  if (mode === 'synthetic-fallback') {
    const points = SYNTHETIC_SNAPSHOTS.filter((s) => {
      if (s.artistId !== artist.id) return false;
      if (query.metric && s.metricKey !== query.metric) return false;
      const ts = Date.parse(s.observedAt);
      if (fromMs !== null && Number.isFinite(fromMs) && ts < fromMs) return false;
      if (toMs !== null && Number.isFinite(toMs) && ts > toMs) return false;
      return s.publicDisplay === 'allowed';
    })
      .sort((a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt))
      .map((s) => ({
        id: s.id,
        metricKey: s.metricKey,
        value: s.value,
        unit: s.unit,
        observedAt: s.observedAt,
        confidence: s.confidence,
        source: s.sourceName,
        publicDisplay: s.publicDisplay,
        isEstimate: s.isEstimate
      }));

    return { found: true, artistSlug: artist.slug, metric: query.metric ?? null, points };
  }

  const db = getDb()!;
  const conditions = [
    eq(metricSnapshots.artistId, artist.id),
    eq(metricSnapshots.publicDisplay, 'allowed')
  ];
  if (query.metric) {
    conditions.push(eq(metricSnapshots.metricKey, query.metric));
  }
  if (fromMs !== null && Number.isFinite(fromMs)) {
    conditions.push(gte(metricSnapshots.observedAt, new Date(fromMs)));
  }
  if (toMs !== null && Number.isFinite(toMs)) {
    conditions.push(lte(metricSnapshots.observedAt, new Date(toMs)));
  }

  const [rows, sources] = await Promise.all([
    db
      .select()
      .from(metricSnapshots)
      .where(and(...conditions))
      .orderBy(metricSnapshots.observedAt),
    db.select().from(metricSources)
  ]);

  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const supersededIds = new Set(
    rows.map((r) => r.supersedesId).filter((id): id is string => Boolean(id))
  );

  const points = rows
    .filter(
      (r) => !supersededIds.has(r.id) && sourceMap.get(r.sourceId)?.publicDisplayAllowed !== false
    )
    .map((r) => ({
      id: r.id,
      metricKey: r.metricKey,
      value: r.value,
      unit: r.unit,
      observedAt: r.observedAt.toISOString(),
      confidence: r.confidence as ConfidenceGrade,
      source: sourceMap.get(r.sourceId)?.name ?? 'Unknown source',
      publicDisplay: r.publicDisplay as PublicDisplayStatus,
      isEstimate: r.isEstimate
    }));

  return { found: true, artistSlug: artist.slug, metric: query.metric ?? null, points };
}

export async function submitArtistClaim(
  data: ValidatedClaimSubmission,
  meta: { ipHash: string; idempotencyKey: string | null; requestId: string }
): Promise<{ application: ApplicationQueueItem; duplicate: boolean }> {
  const db = getDb();
  if (!db) {
    if (meta.idempotencyKey && fallbackStore.idempotencyClaims.has(meta.idempotencyKey)) {
      return {
        application: fallbackStore.idempotencyClaims.get(meta.idempotencyKey)!,
        duplicate: true
      };
    }

    const existing = fallbackStore.applications.find(
      (a) => a.spotifyId === data.spotifyId && a.status === 'pending'
    );
    if (existing) {
      return { application: existing, duplicate: true };
    }

    const created: ApplicationQueueItem = {
      id: randomUUID(),
      artistName: data.artistName,
      city: data.city,
      genre: data.genre,
      spotifyUrl: data.spotifyUrl,
      spotifyId: data.spotifyId,
      monthlyListeners: data.monthlyListeners,
      evidenceStatus: 'none',
      status: 'pending',
      decisionReason: null,
      adminNote: null,
      consentVersion: data.consentVersion,
      artistId: null,
      createdAt: new Date().toISOString(),
      reviewedAt: null
    };
    fallbackStore.applications.unshift(created);
    if (meta.idempotencyKey) {
      fallbackStore.idempotencyClaims.set(meta.idempotencyKey, created);
    }

    await writeAuditLog({
      actorUserId: null,
      action: 'application.submitted',
      entityType: 'application',
      entityId: created.id,
      after: { artistName: created.artistName, spotifyId: created.spotifyId },
      ipHash: meta.ipHash,
      requestId: meta.requestId
    });

    return { application: created, duplicate: false };
  }

  const existingRows = await db
    .select()
    .from(applications)
    .where(and(eq(applications.spotifyId, data.spotifyId), eq(applications.status, 'pending')))
    .limit(1);

  if (existingRows[0]) {
    const r = existingRows[0];
    return {
      duplicate: true,
      application: {
        id: r.id,
        artistName: r.artistName,
        city: r.city,
        genre: r.genre,
        spotifyUrl: r.spotifyUrl,
        spotifyId: r.spotifyId,
        monthlyListeners: r.monthlyListeners,
        evidenceStatus: r.evidenceStatus,
        status: r.status as ApplicationQueueItem['status'],
        decisionReason: r.decisionReason,
        adminNote: r.adminNote,
        consentVersion: r.consentVersion,
        artistId: r.artistId,
        createdAt: r.createdAt.toISOString(),
        reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null
      }
    };
  }

  const socials: Record<string, string> = {};
  if (data.youtubeChannel) {
    socials.youtube = data.youtubeChannel.canonicalUrl;
  }

  const inserted = await db
    .insert(applications)
    .values({
      artistName: data.artistName,
      email: data.email,
      phone: data.phone,
      city: data.city,
      genre: data.genre,
      spotifyUrl: data.spotifyUrl,
      spotifyId: data.spotifyId,
      monthlyListeners: data.monthlyListeners,
      socials,
      bio: data.bio,
      consent: true,
      consentVersion: data.consentVersion,
      evidenceStatus: 'none',
      status: 'pending'
    })
    .returning();

  const row = inserted[0]!;

  await db.insert(consents).values({
    userId: null,
    subjectEmailHash: hashEmail(data.email),
    purpose: 'artist_intake_and_profile_verification',
    version: data.consentVersion,
    ipHash: meta.ipHash
  });

  await db
    .insert(outbox)
    .values({
      type: 'send_email',
      payloadJson: {
        template: 'application_received',
        applicationId: row.id,
        artistName: row.artistName
      },
      idempotencyKey: meta.idempotencyKey
        ? `claim-email:${meta.idempotencyKey}`
        : `claim-email:${row.id}`
    })
    .onConflictDoNothing();

  await writeAuditLog({
    actorUserId: null,
    action: 'application.submitted',
    entityType: 'application',
    entityId: row.id,
    after: { artistName: row.artistName, spotifyId: row.spotifyId, consentVersion: row.consentVersion },
    ipHash: meta.ipHash,
    requestId: meta.requestId
  });

  return {
    duplicate: false,
    application: {
      id: row.id,
      artistName: row.artistName,
      city: row.city,
      genre: row.genre,
      spotifyUrl: row.spotifyUrl,
      spotifyId: row.spotifyId,
      monthlyListeners: row.monthlyListeners,
      evidenceStatus: row.evidenceStatus,
      status: row.status as ApplicationQueueItem['status'],
      decisionReason: row.decisionReason,
      adminNote: row.adminNote,
      consentVersion: row.consentVersion,
      artistId: row.artistId,
      createdAt: row.createdAt.toISOString(),
      reviewedAt: null
    }
  };
}

export async function recordEvidenceFileMetadata(input: {
  artistId: string | null;
  applicationId: string | null;
  type: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
  uploadedBy: string;
  retentionUntil: string;
}): Promise<{ id: string }> {
  const db = getDb();
  if (!db) {
    return { id: randomUUID() };
  }

  const inserted = await db
    .insert(evidenceFiles)
    .values({
      artistId: input.artistId,
      applicationId: input.applicationId,
      type: input.type,
      storageKey: input.storageKey,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      checksum: input.checksum,
      uploadedBy: input.uploadedBy,
      status: 'pending',
      retentionUntil: new Date(input.retentionUntil)
    })
    .returning({ id: evidenceFiles.id });

  return { id: inserted[0]!.id };
}

export async function submitArtistCorrection(input: {
  artistId: string;
  metricKey: string;
  claim: string;
  evidenceFileId?: string | null;
  actorUserId: string;
  ipHash: string;
  requestId: string;
}): Promise<{ id: string; status: string; createdAt: string }> {
  const cleanClaim = sanitizePlainText(input.claim, 1200);
  const cleanMetricKey = sanitizePlainText(input.metricKey, 80);

  const db = getDb();
  if (!db) {
    const item = {
      id: randomUUID(),
      artistId: input.artistId,
      metricKey: cleanMetricKey,
      claim: cleanClaim,
      status: 'open',
      createdAt: new Date().toISOString()
    };
    fallbackStore.corrections.unshift(item);
    await writeAuditLog({
      actorUserId: input.actorUserId,
      action: 'correction.submitted',
      entityType: 'correction',
      entityId: item.id,
      after: { artistId: item.artistId, metricKey: item.metricKey },
      ipHash: input.ipHash,
      requestId: input.requestId
    });
    return { id: item.id, status: item.status, createdAt: item.createdAt };
  }

  const inserted = await db
    .insert(corrections)
    .values({
      artistId: input.artistId,
      metricKey: cleanMetricKey,
      claim: cleanClaim,
      evidenceFileId: input.evidenceFileId ?? null,
      status: 'open'
    })
    .returning();

  const row = inserted[0]!;
  await writeAuditLog({
    actorUserId: input.actorUserId,
    action: 'correction.submitted',
    entityType: 'correction',
    entityId: row.id,
    after: { artistId: row.artistId, metricKey: row.metricKey, status: row.status },
    ipHash: input.ipHash,
    requestId: input.requestId
  });

  return { id: row.id, status: row.status, createdAt: row.createdAt.toISOString() };
}

export async function listAdminApplications(
  status?: string | null
): Promise<ApplicationQueueItem[]> {
  const db = getDb();
  if (!db) {
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      return fallbackStore.applications.filter((a) => a.status === status);
    }
    return [...fallbackStore.applications];
  }

  const rows =
    status && ['pending', 'approved', 'rejected'].includes(status)
      ? await db
          .select()
          .from(applications)
          .where(eq(applications.status, status))
          .orderBy(desc(applications.createdAt))
      : await db.select().from(applications).orderBy(desc(applications.createdAt));

  return rows.map((r) => ({
    id: r.id,
    artistName: r.artistName,
    city: r.city,
    genre: r.genre,
    spotifyUrl: r.spotifyUrl,
    spotifyId: r.spotifyId,
    monthlyListeners: r.monthlyListeners,
    evidenceStatus: r.evidenceStatus,
    status: r.status as ApplicationQueueItem['status'],
    decisionReason: r.decisionReason,
    adminNote: r.adminNote,
    consentVersion: r.consentVersion,
    artistId: r.artistId,
    createdAt: r.createdAt.toISOString(),
    reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null
  }));
}

export async function approveAdminApplication(
  applicationId: string,
  input: {
    reviewerId: string;
    decisionReason: string;
    adminNote?: string | null;
    ipHash: string;
    requestId: string;
  }
): Promise<{ ok: true; applicationId: string; artistId: string; slug: string } | { ok: false; code: string; message: string; status: number }> {
  const cleanReason = sanitizePlainText(input.decisionReason, 400);
  if (cleanReason.length < 3) {
    return { ok: false, status: 400, code: 'DECISION_REASON_REQUIRED', message: 'A decisionReason is required for auditability.' };
  }

  const db = getDb();
  if (!db) {
    const app = fallbackStore.applications.find((a) => a.id === applicationId);
    if (!app) {
      return { ok: false, status: 404, code: 'NOT_FOUND', message: 'Application not found.' };
    }
    if (app.status !== 'pending') {
      return { ok: false, status: 409, code: 'ALREADY_REVIEWED', message: `Application is already ${app.status}.` };
    }
    const artistId = randomUUID();
    const slug = slugifyArtistName(app.artistName);
    const before = { status: app.status };
    app.status = 'approved';
    app.decisionReason = cleanReason;
    app.adminNote = sanitizePlainText(input.adminNote ?? '', 400) || null;
    app.artistId = artistId;
    app.reviewedAt = new Date().toISOString();

    await writeAuditLog({
      actorUserId: input.reviewerId,
      action: 'application.approved',
      entityType: 'application',
      entityId: applicationId,
      before,
      after: { status: 'approved', artistId, decisionReason: cleanReason },
      ipHash: input.ipHash,
      requestId: input.requestId
    });
    return { ok: true, applicationId, artistId, slug };
  }

  const rows = await db
    .select()
    .from(applications)
    .where(eq(applications.id, applicationId))
    .limit(1);
  const app = rows[0];
  if (!app) {
    return { ok: false, status: 404, code: 'NOT_FOUND', message: 'Application not found.' };
  }
  if (app.status !== 'pending') {
    return { ok: false, status: 409, code: 'ALREADY_REVIEWED', message: `Application is already ${app.status}.` };
  }

  const baseSlug = slugifyArtistName(app.artistName);
  const existingSlug = await db
    .select({ id: artists.id })
    .from(artists)
    .where(eq(artists.slug, baseSlug))
    .limit(1);
  const finalSlug = existingSlug[0] ? `${baseSlug}-${app.spotifyId.slice(0, 6).toLowerCase()}` : baseSlug;

  const createdArtists = await db
    .insert(artists)
    .values({
      slug: finalSlug,
      name: app.artistName,
      bio: app.bio,
      city: app.city,
      country: 'NG',
      genres: app.genre ? app.genre.split(/[·,/]+/).map((g) => g.trim()).filter(Boolean) : [],
      status: 'approved',
      verifiedIdentity: false,
      isSynthetic: false
    })
    .returning();

  const createdArtist = createdArtists[0]!;

  await db
    .insert(artistPlatformAccounts)
    .values({
      artistId: createdArtist.id,
      platform: 'spotify',
      externalId: app.spotifyId,
      url: app.spotifyUrl,
      ownershipStatus: 'pending',
      isPrimary: true
    })
    .onConflictDoNothing();

  await db
    .update(applications)
    .set({
      status: 'approved',
      reviewerId: input.reviewerId,
      decisionReason: cleanReason,
      adminNote: sanitizePlainText(input.adminNote ?? '', 400) || null,
      reviewedAt: new Date(),
      artistId: createdArtist.id
    })
    .where(eq(applications.id, applicationId));

  await db
    .insert(outbox)
    .values({
      type: 'send_email',
      payloadJson: {
        template: 'application_approved',
        applicationId,
        artistId: createdArtist.id,
        slug: createdArtist.slug
      },
      idempotencyKey: `approve-email:${applicationId}`
    })
    .onConflictDoNothing();

  await writeAuditLog({
    actorUserId: input.reviewerId,
    action: 'application.approved',
    entityType: 'application',
    entityId: applicationId,
    before: { status: app.status },
    after: { status: 'approved', artistId: createdArtist.id, decisionReason: cleanReason },
    ipHash: input.ipHash,
    requestId: input.requestId
  });

  return { ok: true, applicationId, artistId: createdArtist.id, slug: createdArtist.slug };
}

export async function rejectAdminApplication(
  applicationId: string,
  input: {
    reviewerId: string;
    decisionReason: string;
    adminNote?: string | null;
    ipHash: string;
    requestId: string;
  }
): Promise<{ ok: true; applicationId: string; retentionUntil: string } | { ok: false; code: string; message: string; status: number }> {
  const cleanReason = sanitizePlainText(input.decisionReason, 400);
  if (cleanReason.length < 3) {
    return { ok: false, status: 400, code: 'DECISION_REASON_REQUIRED', message: 'A plain-language decisionReason is required.' };
  }

  // Delete rejected application PII after 90 days per NDPA storage limitation (BLUEPRINT.md §7.7)
  const retentionUntil = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

  const db = getDb();
  if (!db) {
    const app = fallbackStore.applications.find((a) => a.id === applicationId);
    if (!app) {
      return { ok: false, status: 404, code: 'NOT_FOUND', message: 'Application not found.' };
    }
    if (app.status !== 'pending') {
      return { ok: false, status: 409, code: 'ALREADY_REVIEWED', message: `Application is already ${app.status}.` };
    }
    const before = { status: app.status };
    app.status = 'rejected';
    app.decisionReason = cleanReason;
    app.adminNote = sanitizePlainText(input.adminNote ?? '', 400) || null;
    app.reviewedAt = new Date().toISOString();

    await writeAuditLog({
      actorUserId: input.reviewerId,
      action: 'application.rejected',
      entityType: 'application',
      entityId: applicationId,
      before,
      after: { status: 'rejected', decisionReason: cleanReason, retentionUntil: retentionUntil.toISOString() },
      ipHash: input.ipHash,
      requestId: input.requestId
    });
    return { ok: true, applicationId, retentionUntil: retentionUntil.toISOString() };
  }

  const rows = await db
    .select()
    .from(applications)
    .where(eq(applications.id, applicationId))
    .limit(1);
  const app = rows[0];
  if (!app) {
    return { ok: false, status: 404, code: 'NOT_FOUND', message: 'Application not found.' };
  }
  if (app.status !== 'pending') {
    return { ok: false, status: 409, code: 'ALREADY_REVIEWED', message: `Application is already ${app.status}.` };
  }

  await db
    .update(applications)
    .set({
      status: 'rejected',
      reviewerId: input.reviewerId,
      decisionReason: cleanReason,
      adminNote: sanitizePlainText(input.adminNote ?? '', 400) || null,
      reviewedAt: new Date(),
      retentionUntil
    })
    .where(eq(applications.id, applicationId));

  await writeAuditLog({
    actorUserId: input.reviewerId,
    action: 'application.rejected',
    entityType: 'application',
    entityId: applicationId,
    before: { status: app.status },
    after: { status: 'rejected', decisionReason: cleanReason, retentionUntil: retentionUntil.toISOString() },
    ipHash: input.ipHash,
    requestId: input.requestId
  });

  return { ok: true, applicationId, retentionUntil: retentionUntil.toISOString() };
}

export async function addAdminManualMetricSnapshot(
  artistId: string,
  payload: {
    platform: string;
    externalId: string;
    metricKey: string;
    value: number;
    unit: string;
    observedAt: string;
    periodStart?: string | null;
    periodEnd?: string | null;
    sourceUrl?: string | null;
    confidence?: 'A' | 'C';
    evidenceChecksum: string;
    evidenceStorageKey?: string | null;
    artistConsentRecorded: boolean;
    supersedesId?: string | null;
    note?: string | null;
  },
  meta: { reviewerId: string; ipHash: string; requestId: string }
): Promise<
  | { ok: true; snapshotId: string; publicDisplay: PublicDisplayStatus; confidence: ConfidenceGrade }
  | { ok: false; status: number; code: string; message: string; details?: string[] }
> {
  const adapter = new ManualEvidenceAdapter();
  const observations = await adapter.fetch({
    artistId,
    platform: payload.platform,
    externalId: payload.externalId,
    evidencePayload: {
      ...payload,
      reviewedBy: meta.reviewerId
    }
  });

  const observation = observations[0];
  if (!observation) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_OBSERVATION',
      message: 'Could not construct manual evidence observation.'
    };
  }

  const check = adapter.validate(observation);
  if (!check.valid) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Manual metric snapshot failed validation.',
      details: check.errors
    };
  }

  const normalised = adapter.normalise(observation);
  const db = getDb();
  if (!db) {
    const snapshotId = randomUUID();
    await writeAuditLog({
      actorUserId: meta.reviewerId,
      action: 'metric_snapshot.created',
      entityType: 'metric_snapshot',
      entityId: snapshotId,
      after: {
        artistId,
        metricKey: normalised.metricKey,
        value: normalised.value,
        confidence: normalised.confidence,
        publicDisplay: normalised.publicDisplay,
        supersedesId: normalised.supersedesId
      },
      ipHash: meta.ipHash,
      requestId: meta.requestId
    });
    return {
      ok: true,
      snapshotId,
      publicDisplay: normalised.publicDisplay,
      confidence: normalised.confidence
    };
  }

  const sourceRows = await db
    .select({ id: metricSources.id })
    .from(metricSources)
    .where(eq(metricSources.key, adapter.key))
    .limit(1);
  const sourceId = sourceRows[0]?.id;
  if (!sourceId) {
    return {
      ok: false,
      status: 500,
      code: 'SOURCE_NOT_SEEDED',
      message: 'manual_evidence source is missing from metric_sources. Run db:seed first.'
    };
  }

  const inserted = await db
    .insert(metricSnapshots)
    .values({
      artistId: normalised.artistId,
      platformAccountId: normalised.platformAccountId,
      metricKey: normalised.metricKey,
      value: normalised.value,
      unit: normalised.unit,
      periodStart: normalised.periodStart ? new Date(normalised.periodStart) : null,
      periodEnd: normalised.periodEnd ? new Date(normalised.periodEnd) : null,
      observedAt: new Date(normalised.observedAt),
      capturedAt: new Date(normalised.capturedAt),
      sourceId,
      sourceUrl: normalised.sourceUrl,
      method: normalised.method,
      confidence: normalised.confidence,
      isEstimate: normalised.isEstimate,
      publicDisplay: normalised.publicDisplay,
      rawPayloadRef: normalised.rawPayloadRef,
      supersedesId: normalised.supersedesId
    })
    .returning({ id: metricSnapshots.id });

  const snapshotId = inserted[0]!.id;

  // Enqueue asynchronous score recomputation via outbox
  await db
    .insert(outbox)
    .values({
      type: 'recompute_scores',
      payloadJson: { triggerArtistId: artistId, snapshotId },
      idempotencyKey: `recompute:${snapshotId}`
    })
    .onConflictDoNothing();

  await writeAuditLog({
    actorUserId: meta.reviewerId,
    action: 'metric_snapshot.created',
    entityType: 'metric_snapshot',
    entityId: snapshotId,
    after: {
      artistId,
      metricKey: normalised.metricKey,
      value: normalised.value,
      confidence: normalised.confidence,
      publicDisplay: normalised.publicDisplay,
      supersedesId: normalised.supersedesId
    },
    ipHash: meta.ipHash,
    requestId: meta.requestId
  });

  return {
    ok: true,
    snapshotId,
    publicDisplay: normalised.publicDisplay,
    confidence: normalised.confidence
  };
}
