import type { NextRequest } from 'next/server';
import { createRequestId, jsonError, jsonOk } from '@/lib/api-utils.ts';
import { getArtistMetricHistory } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const requestId = createRequestId();
  const { slug } = await context.params;
  const sp = request.nextUrl.searchParams;

  const from = sp.get('from');
  const to = sp.get('to');

  if (from && !Number.isFinite(Date.parse(from))) {
    return jsonError(400, 'INVALID_DATE_RANGE', 'Query parameter "from" must be a valid ISO-8601 date.', {
      requestId
    });
  }
  if (to && !Number.isFinite(Date.parse(to))) {
    return jsonError(400, 'INVALID_DATE_RANGE', 'Query parameter "to" must be a valid ISO-8601 date.', {
      requestId
    });
  }

  const history = await getArtistMetricHistory(slug, {
    metric: sp.get('metric'),
    from,
    to
  });

  if (!history.found) {
    return jsonError(404, 'ARTIST_NOT_FOUND', `No approved artist found for slug "${slug}".`, {
      requestId
    });
  }

  return jsonOk(
    {
      artistSlug: history.artistSlug,
      metric: history.metric,
      points: history.points
    },
    {
      requestId,
      cacheControl: 'public, s-maxage=60, stale-while-revalidate=300'
    }
  );
}
