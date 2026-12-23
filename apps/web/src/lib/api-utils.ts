/**
 * Shared `/api/v1` response helpers, consistent error envelopes, and cursor pagination.
 */

import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';

export const MAX_PAGE_LIMIT = 100;
export const DEFAULT_PAGE_LIMIT = 20;

export function createRequestId(): string {
  return `req_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
}

export function jsonOk<T>(
  payload: T,
  options: { status?: number; requestId?: string; cacheControl?: string } = {}
): NextResponse {
  const requestId = options.requestId ?? createRequestId();
  const headers: Record<string, string> = {
    'X-Request-Id': requestId,
    'Content-Type': 'application/json; charset=utf-8'
  };
  if (options.cacheControl) {
    headers['Cache-Control'] = options.cacheControl;
  }
  return NextResponse.json(payload, {
    status: options.status ?? 200,
    headers
  });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  options: { requestId?: string; details?: unknown } = {}
): NextResponse {
  const requestId = options.requestId ?? createRequestId();
  const errorBody: Record<string, unknown> = {
    code,
    message,
    requestId
  };
  if (options.details !== undefined) {
    errorBody.details = options.details;
  }
  return NextResponse.json(
    { error: errorBody },
    {
      status,
      headers: {
        'X-Request-Id': requestId,
        'Cache-Control': 'no-store'
      }
    }
  );
}

export function parsePageLimit(raw: string | null): number {
  if (!raw) return DEFAULT_PAGE_LIMIT;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_PAGE_LIMIT;
  return Math.min(MAX_PAGE_LIMIT, n);
}

export function getIdempotencyKey(request: Request): string | null {
  const key = request.headers.get('idempotency-key')?.trim();
  if (!key || key.length > 128) return null;
  return key;
}
