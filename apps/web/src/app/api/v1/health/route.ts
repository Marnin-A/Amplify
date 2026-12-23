import { checkDatabaseHealth } from '@/db/index';
import { createRequestId, jsonOk } from '@/lib/api-utils';
import { UG_SIGNAL_MODEL_V1 } from '@/lib/signal-score';

export const dynamic = 'force-dynamic';

export async function GET() {
  const requestId = createRequestId();
  const dbHealth = await checkDatabaseHealth();

  return jsonOk(
    {
      status: dbHealth.mode === 'postgres' && !dbHealth.connected ? 'degraded' : 'ok',
      service: 'ug-market-web',
      version: '0.2.0',
      modelVersion: UG_SIGNAL_MODEL_V1.version,
      region: process.env.VERCEL_REGION ?? 'local',
      database: dbHealth,
      timestamp: new Date().toISOString()
    },
    {
      status: dbHealth.mode === 'postgres' && !dbHealth.connected ? 503 : 200,
      requestId,
      cacheControl: 'no-store'
    }
  );
}
