import type { NextRequest } from 'next/server';
import { createRequestId, jsonError, jsonOk } from '@/lib/api-utils.ts';
import { getPublicArtistBySlug } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const requestId = createRequestId();
  const { slug } = await context.params;

  const { artist, mode } = await getPublicArtistBySlug(slug);
  if (!artist) {
    return jsonError(404, 'ARTIST_NOT_FOUND', `No approved artist found for slug "${slug}".`, {
      requestId
    });
  }

  return jsonOk(
    {
      mode,
      artistSlug: artist.slug,
      isSynthetic: artist.isSynthetic,
      signal: artist.signal
    },
    {
      requestId,
      cacheControl: 'public, s-maxage=60, stale-while-revalidate=300'
    }
  );
}
