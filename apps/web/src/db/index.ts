/**
 * PostgreSQL + Drizzle ORM client configured for EU Neon / Supabase pooled connections.
 * Returns null cleanly when DATABASE_URL is unset so local preview and build-time
 * prerendering can gracefully fall back to clearly-labelled synthetic demo fixtures.
 */

import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.ts';

export type UgDatabase = PostgresJsDatabase<typeof schema>;

interface GlobalDbState {
  __ugPgClient?: ReturnType<typeof postgres>;
  __ugDrizzleDb?: UgDatabase;
}

const globalState = globalThis as unknown as GlobalDbState;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getDb(): UgDatabase | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;

  if (!globalState.__ugPgClient) {
    globalState.__ugPgClient = postgres(url, {
      // `prepare: false` is required for Neon / Supabase PgBouncer transaction poolers
      prepare: false,
      max: Number(process.env.DB_POOL_MAX ?? 5),
      idle_timeout: 20,
      connect_timeout: 10,
      ssl: url.includes('localhost') || url.includes('127.0.0.1') ? false : 'require'
    });
  }

  if (!globalState.__ugDrizzleDb) {
    globalState.__ugDrizzleDb = drizzle(globalState.__ugPgClient, { schema });
  }

  return globalState.__ugDrizzleDb;
}

export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  mode: 'postgres' | 'synthetic-fallback';
  latencyMs: number | null;
}> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    return { connected: false, mode: 'synthetic-fallback', latencyMs: null };
  }

  getDb();
  const client = globalState.__ugPgClient;
  if (!client) {
    return { connected: false, mode: 'synthetic-fallback', latencyMs: null };
  }

  const started = Date.now();
  try {
    await client`SELECT 1`;
    return {
      connected: true,
      mode: 'postgres',
      latencyMs: Date.now() - started
    };
  } catch {
    return {
      connected: false,
      mode: 'postgres',
      latencyMs: Date.now() - started
    };
  }
}

export async function closeDb(): Promise<void> {
  if (globalState.__ugPgClient) {
    await globalState.__ugPgClient.end({ timeout: 5 });
    globalState.__ugPgClient = undefined;
    globalState.__ugDrizzleDb = undefined;
  }
}
