/**
 * Append-only audit log writer (BLUEPRINT.md §7.1 & §11.2).
 * Persists redacted before/after records to PostgreSQL `audit_logs` and emits a
 * PII-redacted structured JSON log line.
 */

import { getDb } from '../db/index.ts';
import { auditLogs } from '../db/schema.ts';
import { createStructuredLog, redactPii } from './validation.ts';

export interface AuditLogInput {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  ipHash?: string | null;
  requestId?: string | null;
}

export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  const safeBefore = input.before ? redactPii(input.before) : null;
  const safeAfter = input.after ? redactPii(input.after) : null;

  const db = getDb();
  if (db) {
    await db.insert(auditLogs).values({
      actorUserId: input.actorUserId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeJson: safeBefore,
      afterJson: safeAfter,
      ipHash: input.ipHash ?? null
    });
  }

  const logEntry = createStructuredLog(
    'info',
    `audit.${input.action}`,
    {
      actorUserId: input.actorUserId,
      entityType: input.entityType,
      entityId: input.entityId,
      before: safeBefore,
      after: safeAfter
    },
    input.requestId ?? null
  );
  console.info(JSON.stringify(logEntry));
}
