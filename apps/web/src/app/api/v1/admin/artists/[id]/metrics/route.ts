import type { NextRequest } from 'next/server';
import { createRequestId, jsonError, jsonOk } from '@/lib/api-utils.ts';
import { getSessionFromRequest, hashClientIp, requireAdminMfa } from '@/lib/auth.ts';
import { addAdminManualMetricSnapshot } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

interface ManualMetricBody {
  platform?: string;
  externalId?: string;
  metricKey?: string;
  value?: number;
  unit?: string;
  observedAt?: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  sourceUrl?: string | null;
  confidence?: 'A' | 'C';
  evidenceChecksum?: string;
  evidenceStorageKey?: string | null;
  artistConsentRecorded?: boolean;
  supersedesId?: string | null;
  note?: string | null;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = createRequestId();
  const guard = requireAdminMfa(getSessionFromRequest(request));
  if (!guard.ok) {
    return jsonError(guard.status, guard.code, guard.message, { requestId });
  }

  let body: ManualMetricBody;
  try {
    body = (await request.json()) as ManualMetricBody;
  } catch {
    return jsonError(400, 'INVALID_JSON', 'Request body must be valid UTF-8 JSON.', { requestId });
  }

  const { id } = await context.params;
  const result = await addAdminManualMetricSnapshot(
    id,
    {
      platform: body.platform ?? 'spotify',
      externalId: body.externalId ?? '',
      metricKey: body.metricKey ?? '',
      value: Number(body.value),
      unit: body.unit ?? '',
      observedAt: body.observedAt ?? '',
      periodStart: body.periodStart ?? null,
      periodEnd: body.periodEnd ?? null,
      sourceUrl: body.sourceUrl ?? null,
      confidence: body.confidence ?? 'C',
      evidenceChecksum: body.evidenceChecksum ?? '',
      evidenceStorageKey: body.evidenceStorageKey ?? null,
      artistConsentRecorded: body.artistConsentRecorded === true,
      supersedesId: body.supersedesId ?? null,
      note: body.note ?? null
    },
    {
      reviewerId: guard.session.userId,
      ipHash: hashClientIp(request),
      requestId
    }
  );

  if (!result.ok) {
    return jsonError(result.status, result.code, result.message, {
      requestId,
      details: result.details
    });
  }

  return jsonOk(
    {
      snapshotId: result.snapshotId,
      confidence: result.confidence,
      publicDisplay: result.publicDisplay,
      immutable: true
    },
    { status: 201, requestId, cacheControl: 'no-store' }
  );
}
