import { createRequestId, jsonOk } from '@/lib/api-utils.ts';
import { getDataSources } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

export async function GET() {
  const requestId = createRequestId();
  const sources = await getDataSources();

  return jsonOk(
    {
      rightsPolicyVersion: 'blueprint-v1.0-section-5',
      sources
    },
    {
      requestId,
      cacheControl: 'public, s-maxage=300, stale-while-revalidate=3600'
    }
  );
}
