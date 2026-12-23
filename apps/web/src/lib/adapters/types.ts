/**
 * Shared adapter contract matching docs/BLUEPRINT.md §7.4 and §5.3 data-rights gates.
 */

export type ConfidenceGrade = 'A' | 'B' | 'C' | 'D';
export type PublicDisplayStatus = 'allowed' | 'restricted';
export type SnapshotMethod =
  | 'api'
  | 'provider'
  | 'manual_evidence'
  | 'statement'
  | 'synthetic';

export interface AdapterRights {
  readonly publicDisplay: boolean;
  readonly derivativeScore: boolean;
  readonly storageDays: number | null;
  readonly attributionText: string;
  readonly licenceReference?: string | null;
}

export interface FetchInput {
  artistId: string;
  externalId: string;
  platform: string;
  since?: string;
  evidencePayload?: Record<string, unknown>;
}

export interface RawObservation {
  artistId: string;
  platformAccountId?: string | null;
  platform: string;
  externalId: string;
  metricKey: string;
  value: number;
  unit: string;
  observedAt: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  sourceUrl?: string | null;
  confidence?: ConfidenceGrade;
  isEstimate?: boolean;
  rawPayloadRef?: string | null;
  metadata?: Record<string, unknown>;
}

export interface AdapterValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface MetricSnapshotInput {
  artistId: string;
  platformAccountId: string | null;
  metricKey: string;
  value: number;
  unit: string;
  periodStart: string | null;
  periodEnd: string | null;
  observedAt: string;
  capturedAt: string;
  sourceKey: string;
  sourceUrl: string | null;
  method: SnapshotMethod;
  confidence: ConfidenceGrade;
  isEstimate: boolean;
  publicDisplay: PublicDisplayStatus;
  derivativeScoreAllowed: boolean;
  rawPayloadRef: string | null;
  note: string | null;
  supersedesId: string | null;
}

export interface MetricAdapter {
  readonly key: string;
  readonly rights: AdapterRights;
  fetch(input: FetchInput): Promise<RawObservation[]>;
  validate(observation: RawObservation): AdapterValidationResult;
  normalise(observation: RawObservation): MetricSnapshotInput;
}

export class RightsGateError extends Error {
  readonly code: 'PUBLIC_DISPLAY_RESTRICTED' | 'DERIVATIVE_SCORE_RESTRICTED';

  constructor(
    code: 'PUBLIC_DISPLAY_RESTRICTED' | 'DERIVATIVE_SCORE_RESTRICTED',
    message: string
  ) {
    super(message);
    this.name = 'RightsGateError';
    this.code = code;
  }
}

export function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  const ts = Date.parse(value);
  return Number.isFinite(ts);
}

export function isFutureTimestamp(iso: string, skewMs = 5 * 60 * 1000): boolean {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return true;
  return ts > Date.now() + skewMs;
}
