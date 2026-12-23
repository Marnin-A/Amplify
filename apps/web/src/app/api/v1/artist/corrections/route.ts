import type { NextRequest } from 'next/server';
import { createRequestId, jsonError, jsonOk } from '@/lib/api-utils.ts';
import {
  getSessionFromRequest,
  hashClientIp,
  requireArtistAccessOrAdminMfa
} from '@/lib/auth.ts';
import { isUserArtistMember, submitArtistCorrection } from '@/lib/data-service.ts';
import { sanitizePlainText } from '@/lib/validation.ts';

export const dynamic = 'force-dynamic';

interface CorrectionBody {
  artistId?: string;
  metricKey?: string;
  claim?: string;
  evidenceFileId?: string | null;
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const session = getSessionFromRequest(request);
  if (!session) {
    return jsonError(401, 'UNAUTHENTICATED', 'Authentication required.', { requestId });
  }

  let body: CorrectionBody;
  try {
    body = (await request.json()) as CorrectionBody;
  } catch {
    return jsonError(400, 'INVALID_JSON', 'Request body must be valid UTF-8 JSON.', { requestId });
  }

  const artistId = sanitizePlainText(body.artistId ?? '', 64);
  const metricKey = sanitizePlainText(body.metricKey ?? '', 80);
  const claim = sanitizePlainText(body.claim ?? '', 1200);

  if (!artistId || !metricKey || claim.length < 10) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'artistId, metricKey, and a plain-language claim (>= 10 characters) are required.',
      { requestId }
    );
  }

  const guard = await requireArtistAccessOrAdminMfa(session, artistId, isUserArtistMember);
  if (!guard.ok) {
    return jsonError(guard.status, guard.code, guard.message, { requestId });
  }

  const created = await submitArtistCorrection({
    artistId,
    metricKey,
    claim,
    evidenceFileId: body.evidenceFileId ?? null,
    actorUserId: guard.session.userId,
    ipHash: hashClientIp(request),
    requestId
  });

  return jsonOk(
    {
      correction: created,
      message:
        'Correction ticket submitted. Accepted corrections insert a superseding snapshot and never overwrite history.'
    },
    { status: 201, requestId, cacheControl: 'no-store' }
  );
}
