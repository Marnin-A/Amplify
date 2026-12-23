/**
 * ManualEvidenceAdapter — Phase 2 primary bootstrap adapter (BLUEPRINT.md §5.6 & §7.4).
 * Converts admin-reviewed artist-consented exports/screenshots (Grade C) or audited
 * first-party statements (Grade A) into immutable MetricSnapshotInput rows.
 */

import type {
  AdapterRights,
  AdapterValidationResult,
  ConfidenceGrade,
  FetchInput,
  MetricAdapter,
  MetricSnapshotInput,
  RawObservation
} from './types.ts';
import { isFutureTimestamp, isValidIsoTimestamp } from './types.ts';

const SHA256_RE = /^[a-f0-9]{64}$/i;

export interface ManualEvidenceMetadata {
  evidenceChecksum?: string;
  reviewedBy?: string;
  artistConsentRecorded?: boolean;
  documentType?:
    | 'spotify_for_artists'
    | 'youtube_studio'
    | 'boomplay_dashboard'
    | 'audiomack_dashboard'
    | 'royalty_statement'
    | 'other';
  supersedesId?: string | null;
  note?: string | null;
}

export class ManualEvidenceAdapter implements MetricAdapter {
  readonly key = 'manual_evidence';
  readonly rights: AdapterRights = Object.freeze({
    publicDisplay: true,
    derivativeScore: true,
    storageDays: 365,
    attributionText:
      'Artist-provided dashboard export or statement reviewed by UG MARKET (self-reported unless Grade A audited).'
  });

  async fetch(input: FetchInput): Promise<RawObservation[]> {
    const payload = input.evidencePayload;
    if (!payload) {
      return [];
    }

    const metricKey = typeof payload.metricKey === 'string' ? payload.metricKey.trim() : '';
    const unit = typeof payload.unit === 'string' ? payload.unit.trim() : '';
    const observedAt = typeof payload.observedAt === 'string' ? payload.observedAt.trim() : '';
    const value = Number(payload.value);

    const observation: RawObservation = {
      artistId: input.artistId,
      platformAccountId:
        typeof payload.platformAccountId === 'string' ? payload.platformAccountId : null,
      platform: input.platform,
      externalId: input.externalId,
      metricKey,
      value,
      unit,
      observedAt,
      periodStart: typeof payload.periodStart === 'string' ? payload.periodStart : null,
      periodEnd: typeof payload.periodEnd === 'string' ? payload.periodEnd : null,
      sourceUrl: typeof payload.sourceUrl === 'string' ? payload.sourceUrl : null,
      confidence: (payload.confidence as ConfidenceGrade | undefined) ?? 'C',
      isEstimate: Boolean(payload.isEstimate ?? false),
      rawPayloadRef:
        typeof payload.evidenceStorageKey === 'string' ? payload.evidenceStorageKey : null,
      metadata: {
        evidenceChecksum: payload.evidenceChecksum,
        reviewedBy: payload.reviewedBy,
        artistConsentRecorded: payload.artistConsentRecorded,
        documentType: payload.documentType,
        supersedesId: payload.supersedesId ?? null,
        note: payload.note ?? null
      }
    };

    return [observation];
  }

  validate(observation: RawObservation): AdapterValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const meta = (observation.metadata ?? {}) as ManualEvidenceMetadata;

    if (!observation.artistId || !observation.artistId.trim()) {
      errors.push('artistId is required.');
    }
    if (!observation.metricKey || !observation.metricKey.trim()) {
      errors.push('metricKey is required.');
    }
    if (!observation.unit || !observation.unit.trim()) {
      errors.push('unit is required.');
    }
    if (!Number.isFinite(observation.value) || observation.value < 0) {
      errors.push('value must be a finite non-negative number.');
    }
    if (!isValidIsoTimestamp(observation.observedAt)) {
      errors.push('observedAt must be a valid ISO-8601 timestamp.');
    } else if (isFutureTimestamp(observation.observedAt)) {
      errors.push('observedAt cannot be in the future.');
    }

    if (observation.periodStart && !isValidIsoTimestamp(observation.periodStart)) {
      errors.push('periodStart must be a valid ISO-8601 timestamp when provided.');
    }
    if (observation.periodEnd && !isValidIsoTimestamp(observation.periodEnd)) {
      errors.push('periodEnd must be a valid ISO-8601 timestamp when provided.');
    }
    if (
      observation.periodStart &&
      observation.periodEnd &&
      Date.parse(observation.periodStart) > Date.parse(observation.periodEnd)
    ) {
      errors.push('periodStart cannot be after periodEnd.');
    }

    const grade = observation.confidence ?? 'C';
    if (grade !== 'A' && grade !== 'C') {
      errors.push('ManualEvidenceAdapter only accepts confidence grade A (audited statement) or C (artist-supplied export).');
    }

    if (!meta.reviewedBy || typeof meta.reviewedBy !== 'string' || !meta.reviewedBy.trim()) {
      errors.push('reviewedBy is required: manual evidence must pass human review before snapshot ingestion.');
    }

    if (
      !meta.evidenceChecksum ||
      typeof meta.evidenceChecksum !== 'string' ||
      !SHA256_RE.test(meta.evidenceChecksum.trim())
    ) {
      errors.push('A valid 64-character SHA-256 evidenceChecksum is required.');
    }

    if (meta.artistConsentRecorded !== true) {
      warnings.push(
        'artistConsentRecorded is not true; snapshot will be stored with publicDisplay="restricted".'
      );
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  normalise(observation: RawObservation): MetricSnapshotInput {
    const check = this.validate(observation);
    if (!check.valid) {
      throw new Error(`Invalid manual evidence observation: ${check.errors.join(' ')}`);
    }

    const meta = (observation.metadata ?? {}) as ManualEvidenceMetadata;
    const confidence: ConfidenceGrade = observation.confidence === 'A' ? 'A' : 'C';
    const consentGranted = meta.artistConsentRecorded === true;
    const publicDisplay =
      this.rights.publicDisplay && consentGranted ? 'allowed' : 'restricted';

    const defaultNote =
      confidence === 'C'
        ? 'Self-reported artist dashboard evidence reviewed by UG MARKET; excluded from verified totals and headline leaderboards.'
        : 'Audited first-party statement reviewed by UG MARKET.';

    return {
      artistId: observation.artistId,
      platformAccountId: observation.platformAccountId ?? null,
      metricKey: observation.metricKey.trim(),
      value: observation.value,
      unit: observation.unit.trim(),
      periodStart: observation.periodStart ?? null,
      periodEnd: observation.periodEnd ?? null,
      observedAt: new Date(observation.observedAt).toISOString(),
      capturedAt: new Date().toISOString(),
      sourceKey: this.key,
      sourceUrl: observation.sourceUrl ?? null,
      method: confidence === 'A' ? 'statement' : 'manual_evidence',
      confidence,
      isEstimate: Boolean(observation.isEstimate ?? false),
      publicDisplay,
      derivativeScoreAllowed: this.rights.derivativeScore && consentGranted,
      rawPayloadRef: observation.rawPayloadRef ?? null,
      note: typeof meta.note === 'string' && meta.note.trim() ? meta.note.trim() : defaultNote,
      supersedesId: typeof meta.supersedesId === 'string' ? meta.supersedesId : null
    };
  }
}
