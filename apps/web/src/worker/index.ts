/**
 * Phase 2 Option A Idempotent Background Worker (BLUEPRINT.md §6.2 & §7.3).
 *
 * Processes durable jobs from PostgreSQL `outbox`:
 * - `send_email` (Resend free tier)
 * - `recompute_scores` (re-evaluates UG Signal Score v1.0 cohort and persists `artist_scores`)
 * - `purge_expired_evidence` (NDPA storage-limitation enforcement on expired evidence & rejected applications)
 * - `ingest_youtube_metrics` (free-tier YouTube Data API v3 `channels.list` ingestion)
 *
 * Can run continuously (`npm run worker`) or as a single batch via Vercel Cron
 * (`GET /api/v1/worker/tick`).
 */

import { and, desc, eq, inArray, lte, ne, or } from 'drizzle-orm';
import { Resend } from 'resend';
import { closeDb, getDb } from '../db/index.ts';
import {
  applications,
  artistPlatformAccounts,
  artistScores,
  artists,
  evidenceFiles,
  ingestionRuns,
  metricSnapshots,
  metricSources,
  outbox,
  scoreModels
} from '../db/schema.ts';
import type { ConfidenceGrade } from '../lib/adapters/types.ts';
import { YouTubeAdapter } from '../lib/adapters/youtube.ts';
import { computeCohortSignalScores, UG_SIGNAL_MODEL_V1 } from '../lib/signal-score.ts';
import { createStructuredLog } from '../lib/validation.ts';

const MAX_ATTEMPTS = 5;

export interface OutboxBatchSummary {
  mode: 'postgres' | 'synthetic-fallback';
  claimed: number;
  completed: number;
  failed: number;
  deadLettered: number;
}

async function handleSendEmail(payload: Record<string, unknown>): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || 'UG MARKET <noreply@example.com>';
  let to = typeof payload.to === 'string' && payload.to.trim() ? payload.to.trim() : null;

  if (!to && typeof payload.applicationId === 'string' && payload.applicationId.trim()) {
    const db = getDb();
    if (db) {
      const appRows = await db
        .select({ email: applications.email })
        .from(applications)
        .where(eq(applications.id, payload.applicationId.trim()))
        .limit(1);
      to = appRows[0]?.email ?? null;
    }
  }

  if (!apiKey || !to) {
    console.info(
      JSON.stringify(
        createStructuredLog('info', 'worker.email.skipped_unconfigured', {
          template: payload.template ?? 'unknown',
          hasApiKey: Boolean(apiKey),
          hasRecipient: Boolean(to)
        })
      )
    );
    return;
  }

  const resend = new Resend(apiKey);
  const template = String(payload.template ?? 'notification');
  const subject =
    template === 'application_approved'
      ? 'UG MARKET — Your artist profile has been approved'
      : 'UG MARKET — Application received';

  const result = await resend.emails.send({
    from,
    to,
    subject,
    text: `Update from UG MARKET (${template}). Visit ${process.env.APP_URL ?? 'https://ugmarket.example'} for provenance details.`
  });

  if (result.error) {
    throw new Error(`Resend API error: ${result.error.message}`);
  }
}

async function handleRecomputeScores(): Promise<void> {
  const db = getDb();
  if (!db) return;

  const modelRows = await db
    .select()
    .from(scoreModels)
    .where(eq(scoreModels.version, UG_SIGNAL_MODEL_V1.version))
    .limit(1);
  const model = modelRows[0];
  if (!model) {
    throw new Error(`Score model ${UG_SIGNAL_MODEL_V1.version} not found in score_models.`);
  }

  const [artistRows, sourceRows, snapshotRows] = await Promise.all([
    db.select().from(artists).where(inArray(artists.status, ['approved', 'opted_out'])),
    db.select().from(metricSources),
    db.select().from(metricSnapshots).orderBy(desc(metricSnapshots.observedAt))
  ]);

  const sourceMap = new Map(sourceRows.map((s) => [s.id, s]));
  const scoreMap = computeCohortSignalScores(
    artistRows.map((a) => ({ artistId: a.id, optedOut: a.status === 'opted_out' })),
    snapshotRows.map((s) => {
      const src = sourceMap.get(s.sourceId);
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
    })
  );

  const now = new Date();
  for (const result of scoreMap.values()) {
    await db.insert(artistScores).values({
      artistId: result.artistId,
      modelId: model.id,
      score: result.score,
      band: result.band,
      coverage: result.coverage,
      confidence: result.confidence ?? 'D',
      status: result.status,
      isSelfReported: result.isSelfReported,
      leaderboardEligible: result.leaderboardEligible,
      asOf: result.asOf ? new Date(result.asOf) : now,
      breakdownJson: {
        pillars: result.breakdown,
        inputSnapshotIds: result.inputSnapshotIds,
        reason: result.reason,
        comparableSnapshotSpanDays: result.comparableSnapshotSpanDays
      },
      computedAt: now
    });
  }
}

async function handlePurgeExpiredEvidence(): Promise<void> {
  const db = getDb();
  if (!db) return;

  const now = new Date();
  await db
    .update(evidenceFiles)
    .set({ status: 'expired' })
    .where(and(lte(evidenceFiles.retentionUntil, now), ne(evidenceFiles.status, 'expired')));
}

async function handleIngestYouTubeMetrics(payload: Record<string, unknown>): Promise<void> {
  const db = getDb();
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!db || !apiKey) return;

  const adapter = new YouTubeAdapter({
    apiKey,
    derivativeScoreAllowed: process.env.YOUTUBE_DERIVATIVE_SCORE_ALLOWED === 'true'
  });

  const sourceRows = await db
    .select({ id: metricSources.id })
    .from(metricSources)
    .where(eq(metricSources.key, adapter.key))
    .limit(1);
  const sourceId = sourceRows[0]?.id;
  if (!sourceId) return;

  const runKey =
    typeof payload.idempotencyKey === 'string'
      ? payload.idempotencyKey
      : `youtube:${new Date().toISOString().slice(0, 10)}`;

  const existingRun = await db
    .select({ id: ingestionRuns.id })
    .from(ingestionRuns)
    .where(eq(ingestionRuns.idempotencyKey, runKey))
    .limit(1);
  if (existingRun[0]) return; // Idempotent skip

  const runInserted = await db
    .insert(ingestionRuns)
    .values({
      provider: adapter.key,
      status: 'running',
      idempotencyKey: runKey
    })
    .returning({ id: ingestionRuns.id });
  const runId = runInserted[0]!.id;

  let rowsRead = 0;
  let rowsWritten = 0;

  try {
    const accounts = await db
      .select()
      .from(artistPlatformAccounts)
      .where(
        and(
          eq(artistPlatformAccounts.platform, 'youtube'),
          eq(artistPlatformAccounts.ownershipStatus, 'verified')
        )
      );

    for (const acc of accounts) {
      const observations = await adapter.fetch({
        artistId: acc.artistId,
        externalId: acc.externalId,
        platform: 'youtube'
      });
      rowsRead += observations.length;

      for (const obs of observations) {
        const snap = adapter.normalise({ ...obs, platformAccountId: acc.id });
        await db.insert(metricSnapshots).values({
          artistId: snap.artistId,
          platformAccountId: snap.platformAccountId,
          metricKey: snap.metricKey,
          value: snap.value,
          unit: snap.unit,
          observedAt: new Date(snap.observedAt),
          capturedAt: new Date(snap.capturedAt),
          sourceId,
          sourceUrl: snap.sourceUrl,
          method: snap.method,
          confidence: snap.confidence,
          isEstimate: snap.isEstimate,
          publicDisplay: snap.publicDisplay,
          ingestionRunId: runId
        });
        rowsWritten += 1;
      }
    }

    await db
      .update(ingestionRuns)
      .set({ status: 'succeeded', finishedAt: new Date(), rowsRead, rowsWritten })
      .where(eq(ingestionRuns.id, runId));
  } catch (error) {
    await db
      .update(ingestionRuns)
      .set({
        status: 'failed',
        finishedAt: new Date(),
        rowsRead,
        rowsWritten,
        error: error instanceof Error ? error.message : String(error)
      })
      .where(eq(ingestionRuns.id, runId));
    throw error;
  }
}

/**
 * Claims and processes up to `batchSize` due jobs from the `outbox` table.
 */
export async function processOutboxBatch(batchSize = 10): Promise<OutboxBatchSummary> {
  const db = getDb();
  if (!db) {
    return {
      mode: 'synthetic-fallback',
      claimed: 0,
      completed: 0,
      failed: 0,
      deadLettered: 0
    };
  }

  const now = new Date();
  const dueJobs = await db
    .select()
    .from(outbox)
    .where(
      and(
        or(eq(outbox.status, 'pending'), eq(outbox.status, 'failed')),
        lte(outbox.nextAttemptAt, now)
      )
    )
    .limit(batchSize);

  let completed = 0;
  let failed = 0;
  let deadLettered = 0;

  for (const job of dueJobs) {
    const claimedRows = await db
      .update(outbox)
      .set({ status: 'processing', attempts: job.attempts + 1 })
      .where(and(eq(outbox.id, job.id), eq(outbox.status, job.status)))
      .returning({ id: outbox.id });

    if (claimedRows.length === 0) continue; // Another worker claimed it

    try {
      const payload = (job.payloadJson ?? {}) as Record<string, unknown>;
      switch (job.type) {
        case 'send_email':
          await handleSendEmail(payload);
          break;
        case 'recompute_scores':
          await handleRecomputeScores();
          break;
        case 'purge_expired_evidence':
          await handlePurgeExpiredEvidence();
          break;
        case 'ingest_youtube_metrics':
          await handleIngestYouTubeMetrics(payload);
          break;
        default:
          throw new Error(`Unknown outbox job type: ${job.type}`);
      }

      await db
        .update(outbox)
        .set({ status: 'completed', processedAt: new Date(), lastError: null })
        .where(eq(outbox.id, job.id));
      completed += 1;
    } catch (error) {
      const nextAttemptCount = job.attempts + 1;
      const isDead = nextAttemptCount >= MAX_ATTEMPTS;
      const backoffMs = Math.min(3600_000, 30_000 * 2 ** nextAttemptCount);
      await db
        .update(outbox)
        .set({
          status: isDead ? 'dead_letter' : 'failed',
          nextAttemptAt: new Date(Date.now() + backoffMs),
          lastError: error instanceof Error ? error.message : String(error)
        })
        .where(eq(outbox.id, job.id));

      if (isDead) {
        deadLettered += 1;
      } else {
        failed += 1;
      }
    }
  }

  return {
    mode: 'postgres',
    claimed: dueJobs.length,
    completed,
    failed,
    deadLettered
  };
}

// Standalone daemon mode when run via `npm run worker`
const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('worker/index.ts') || process.argv[1].endsWith('worker/index.js'));

if (isDirectExecution) {
  const runOnce = process.argv.includes('--once');
  let stopped = false;

  const shutdown = async () => {
    stopped = true;
    await closeDb();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  (async () => {
    do {
      const summary = await processOutboxBatch(20);
      console.info(JSON.stringify(createStructuredLog('info', 'worker.batch.done', { ...summary })));
      if (runOnce) break;
      await new Promise((resolve) => setTimeout(resolve, 15_000));
    } while (!stopped);
    await closeDb();
  })().catch(async (err: unknown) => {
    console.error(
      JSON.stringify(
        createStructuredLog('error', 'worker.fatal', {
          message: err instanceof Error ? err.message : String(err)
        })
      )
    );
    await closeDb();
    process.exit(1);
  });
}
