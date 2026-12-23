import type { NextRequest } from 'next/server';
import { createRequestId, jsonError, jsonOk } from '@/lib/api-utils.ts';
import { getSessionFromRequest, requireAdminMfa } from '@/lib/auth.ts';
import { listAdminApplications } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  const guard = requireAdminMfa(getSessionFromRequest(request));
  if (!guard.ok) {
    return jsonError(guard.status, guard.code, guard.message, { requestId });
  }

  const status = request.nextUrl.searchParams.get('status');
  if (status && !['pending', 'approved', 'rejected'].includes(status)) {
    return jsonError(
      400,
      'INVALID_STATUS_FILTER',
      'Status filter must be one of: pending, approved, rejected.',
      { requestId }
    );
  }

  const items = await listAdminApplications(status);
  return jsonOk(
    {
      status: status ?? 'all',
      count: items.length,
      applications: items
    },
    { requestId, cacheControl: 'no-store' }
  );
}
