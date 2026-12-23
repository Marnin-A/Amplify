import type { NextRequest } from 'next/server';
import { createRequestId, jsonError, jsonOk } from '@/lib/api-utils.ts';
import { verifyCronSecret } from '@/lib/auth.ts';
import { processOutboxBatch } from '@/worker/index.ts';

export const dynamic = 'force-dynamic';

/**
 * Serverless cron trigger configured in `vercel.json` for EU Frankfurt (`fra1`)
 * strictly-free deployment. Protected via constant-time `CRON_SECRET` Bearer verification.
 */
export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  if (!verifyCronSecret(request)) {
    return jsonError(401, 'UNAUTHORIZED_CRON', 'Missing or invalid cron bearer secret.', {
      requestId
    });
  }

  const summary = await processOutboxBatch(20);
  return jsonOk({ worker: summary }, { requestId, cacheControl: 'no-store' });
}
