import type { NextRequest } from 'next/server';
import {
  createRequestId,
  getIdempotencyKey,
  jsonError,
  jsonOk
} from '@/lib/api-utils.ts';
import { hashClientIp } from '@/lib/auth.ts';
import { submitArtistClaim } from '@/lib/data-service.ts';
import { validateClaimSubmission, type ClaimSubmissionInput } from '@/lib/validation.ts';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  let body: Partial<ClaimSubmissionInput>;
  try {
    body = (await request.json()) as Partial<ClaimSubmissionInput>;
  } catch {
    return jsonError(400, 'INVALID_JSON', 'Request body must be valid UTF-8 JSON.', {
      requestId
    });
  }

  const validation = validateClaimSubmission(body);
  if (!validation.ok) {
    if (validation.isHoneypot) {
      return jsonError(400, 'SPAM_REJECTED', 'Submission could not be accepted.', { requestId });
    }
    return jsonError(400, 'VALIDATION_ERROR', 'Claim submission failed validation.', {
      requestId,
      details: validation.issues
    });
  }

  const result = await submitArtistClaim(validation.data, {
    ipHash: hashClientIp(request),
    idempotencyKey: getIdempotencyKey(request),
    requestId
  });

  if (result.duplicate) {
    return jsonError(
      409,
      'DUPLICATE_CLAIM',
      'A pending application for this Spotify artist account already exists.',
      { requestId, details: { applicationId: result.application.id } }
    );
  }

  return jsonOk(
    {
      application: result.application,
      message:
        'Application received for human review. Metrics remain unverified until account ownership and evidence are reviewed.'
    },
    { status: 201, requestId, cacheControl: 'no-store' }
  );
}
