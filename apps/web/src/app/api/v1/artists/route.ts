import type { NextRequest } from 'next/server';
import { createRequestId, jsonOk, parsePageLimit } from '@/lib/api-utils.ts';
import { listPublicArtists } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  const sp = request.nextUrl.searchParams;

  const result = await listPublicArtists({
    city: sp.get('city'),
    genre: sp.get('genre'),
    band: sp.get('band'),
    sort: sp.get('sort'),
    cursor: sp.get('cursor'),
    limit: parsePageLimit(sp.get('limit'))
  });

  return jsonOk(
    {
      mode: result.mode,
      total: result.total,
      nextCursor: result.nextCursor,
      artists: result.items
    },
    {
      requestId,
      cacheControl: 'public, s-maxage=60, stale-while-revalidate=300'
    }
  );
}
