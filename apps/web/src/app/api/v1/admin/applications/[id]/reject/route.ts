import type { NextRequest } from 'next/server';
import { createRequestId, jsonError, jsonOk } from '@/lib/api-utils.ts';
import { getSessionFromRequest, hashClientIp, requireAdminMfa } from '@/lib/auth.ts';
import { rejectAdminApplication } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

interface ReviewBody {
  decisionReason?: string;
  adminNote?: string | null;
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

  let body: ReviewBody;
  try {
    body = (await request.json()) as ReviewBody;
  } catch {
    return jsonError(400, 'INVALID_JSON', 'Request body must be valid UTF-8 JSON.', { requestId });
  }

  const { id } = await context.params;
  const result = await rejectAdminApplication(id, {
    reviewerId: guard.session.userId,
    decisionReason: body.decisionReason ?? '',
    adminNote: body.adminNote ?? null,
    ipHash: hashClientIp(request),
    requestId
  });

  if (!result.ok) {
    return jsonError(result.status, result.code, result.message, { requestId });
  }

  return jsonOk(
    {
      rejected: true,
      applicationId: result.applicationId,
      retentionUntil: result.retentionUntil
    },
    { requestId, cacheControl: 'no-store' }
  );
}
