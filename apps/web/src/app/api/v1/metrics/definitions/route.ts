import { createRequestId, jsonOk } from '@/lib/api-utils';
import { getMetricDefinitions } from '@/lib/data-service';
import { UG_SIGNAL_MODEL_V1 } from '@/lib/signal-score';

export const dynamic = 'force-dynamic';

export async function GET() {
  const requestId = createRequestId();
  const definitions = await getMetricDefinitions();

  return jsonOk(
    {
      modelVersion: UG_SIGNAL_MODEL_V1.version,
      definitions
    },
    {
      requestId,
      cacheControl: 'public, s-maxage=300, stale-while-revalidate=3600'
    }
  );
}
