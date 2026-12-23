/**
 * LicensedProviderAdapter — Contract-gated adapter for paid cross-platform analytics
 * providers (Chartmetric, Soundcharts, Viberate) per BLUEPRINT.md §5.2, §5.3 & §7.4.
 *
 * SECURITY / COMPLIANCE INVARIANT:
 * - Defaults to `publicDisplay: false` and `derivativeScore: false`.
 * - Rights flags are deeply frozen and CANNOT be elevated unless BOTH an explicit
 *   boolean flag AND a non-empty written `licenceReference` contract ID are provided.
 * - Any attempt to export a snapshot to a public surface when `rights.publicDisplay`
 *   is false throws `RightsGateError`.
 * - Any attempt to use a snapshot in a public derivative score when
 *   `rights.derivativeScore` is false throws `RightsGateError`.
 * - Caller/raw payload fields trying to spoof `publicDisplay: 'allowed'` are ignored.
 */

import type {
  AdapterRights,
  AdapterValidationResult,
  FetchInput,
  MetricAdapter,
  MetricSnapshotInput,
  RawObservation
} from './types.ts';
import { RightsGateError, isFutureTimestamp, isValidIsoTimestamp } from './types.ts';

export type LicensedProviderKey = 'chartmetric' | 'soundcharts' | 'viberate';

export interface LicensedProviderConfig {
  provider: LicensedProviderKey;
  /** Written contract / licence addendum identifier required before enabling public/derivative rights. */
  licenceReference?: string | null;
  publicDisplay?: boolean;
  derivativeScore?: boolean;
  storageDays?: number | null;
  attributionText?: string;
}

export interface PublicMetricOutput {
  artistId: string;
  metricKey: string;
  value: number;
  unit: string;
  observedAt: string;
  sourceKey: string;
  confidence: 'B';
  attribution: string;
  publicDisplay: 'allowed';
}

export class LicensedProviderAdapter implements MetricAdapter {
  readonly key: string;
  readonly provider: LicensedProviderKey;
  readonly rights: AdapterRights;

  constructor(config: LicensedProviderConfig) {
    this.provider = config.provider;
    this.key = `licensed_${config.provider}`;

    const licenceRef =
      typeof config.licenceReference === 'string' && config.licenceReference.trim().length > 0
        ? config.licenceReference.trim()
        : null;

    // Hard compliance gate: without a written licenceReference, public display and
    // derivative scoring are unconditionally forced to false.
    const canPublicDisplay = Boolean(licenceRef && config.publicDisplay === true);
    const canDerivativeScore = Boolean(
      licenceRef && canPublicDisplay && config.derivativeScore === true
    );
    const storageDays =
      typeof config.storageDays === 'number' && config.storageDays >= 0
        ? Math.floor(config.storageDays)
        : 0;

    this.rights = Object.freeze({
      publicDisplay: canPublicDisplay,
      derivativeScore: canDerivativeScore,
      storageDays,
      licenceReference: licenceRef,
      attributionText:
        config.attributionText ??
        `Licensed analytics data via ${config.provider}${licenceRef ? ` (Licence ${licenceRef})` : ' (admin-only; no public display licence)'}.`
    });

    Object.freeze(this);
  }

  async fetch(input: FetchInput): Promise<RawObservation[]> {
    if (!this.rights.licenceReference) {
      throw new RightsGateError(
        'PUBLIC_DISPLAY_RESTRICTED',
        `Licensed provider "${this.provider}" cannot fetch live feeds without a recorded licenceReference.`
      );
    }
    // Live HTTP integration is intentionally deferred to Phase 5 after written contract sign-off.
    void input;
    return [];
  }

  validate(observation: RawObservation): AdapterValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!observation.artistId?.trim()) {
      errors.push('artistId is required.');
    }
    if (!observation.externalId?.trim()) {
      errors.push('externalId is required.');
    }
    if (!observation.metricKey?.trim()) {
      errors.push('metricKey is required.');
    }
    if (!observation.unit?.trim()) {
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

    if (!this.rights.publicDisplay) {
      warnings.push(
        'publicDisplay is restricted by contract gate; snapshot is admin-only and excluded from public output.'
      );
    }
    if (!this.rights.derivativeScore) {
      warnings.push(
        'derivativeScore is restricted by contract gate; snapshot is excluded from public UG Signal Score computation.'
      );
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  /**
   * Normalises a provider observation while unconditionally enforcing `this.rights`.
   * Any spoofed `publicDisplay` or `derivativeScoreAllowed` fields in the input metadata are ignored.
   */
  normalise(observation: RawObservation): MetricSnapshotInput {
    const check = this.validate(observation);
    if (!check.valid) {
      throw new Error(`Invalid licensed provider observation: ${check.errors.join(' ')}`);
    }

    const allowRawRef = this.rights.storageDays !== null && this.rights.storageDays > 0;

    return Object.freeze({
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
      method: 'provider',
      confidence: 'B',
      isEstimate: Boolean(observation.isEstimate ?? false),
      // Strictly derived from frozen adapter rights — never from caller/observation metadata.
      publicDisplay: this.rights.publicDisplay ? 'allowed' : 'restricted',
      derivativeScoreAllowed: this.rights.derivativeScore,
      rawPayloadRef: allowRawRef ? (observation.rawPayloadRef ?? null) : null,
      note: this.rights.attributionText,
      supersedesId: null
    });
  }

  /**
   * Hard runtime gate refusing public output whenever `rights.publicDisplay` is false
   * or the snapshot originates from a different provider/source.
   */
  toPublicMetric(snapshot: MetricSnapshotInput): PublicMetricOutput {
    if (snapshot.sourceKey !== this.key) {
      throw new RightsGateError(
        'PUBLIC_DISPLAY_RESTRICTED',
        `Cross-provider smuggling blocked: snapshot sourceKey "${snapshot.sourceKey}" does not match adapter "${this.key}".`
      );
    }

    if (!this.rights.publicDisplay || snapshot.publicDisplay !== 'allowed') {
      throw new RightsGateError(
        'PUBLIC_DISPLAY_RESTRICTED',
        `Public display is blocked for ${this.key}: written public-display licence is required (BLUEPRINT.md §5.3).`
      );
    }

    return Object.freeze({
      artistId: snapshot.artistId,
      metricKey: snapshot.metricKey,
      value: snapshot.value,
      unit: snapshot.unit,
      observedAt: snapshot.observedAt,
      sourceKey: this.key,
      confidence: 'B',
      attribution: this.rights.attributionText,
      publicDisplay: 'allowed'
    });
  }

  /**
   * Hard runtime gate refusing derivative score usage whenever `rights.derivativeScore` is false
   * or the snapshot originates from a different provider/source.
   */
  assertDerivativeScoreAllowed(snapshot?: MetricSnapshotInput): void {
    if (snapshot && snapshot.sourceKey !== this.key) {
      throw new RightsGateError(
        'DERIVATIVE_SCORE_RESTRICTED',
        `Cross-provider smuggling blocked: snapshot sourceKey "${snapshot.sourceKey}" does not match adapter "${this.key}".`
      );
    }

    if (
      !this.rights.publicDisplay ||
      !this.rights.derivativeScore ||
      (snapshot && (!snapshot.derivativeScoreAllowed || snapshot.publicDisplay !== 'allowed'))
    ) {
      throw new RightsGateError(
        'DERIVATIVE_SCORE_RESTRICTED',
        `Derivative scoring is blocked for ${this.key}: written public-display AND derivative-score rights are required (BLUEPRINT.md §5.3).`
      );
    }
  }
}
