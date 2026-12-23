import type { NextRequest } from 'next/server';
import { createRequestId, jsonError, jsonOk } from '@/lib/api-utils.ts';
import { writeAuditLog } from '@/lib/audit.ts';
import {
  getSessionFromRequest,
  hashClientIp,
  requireArtistAccessOrAdminMfa
} from '@/lib/auth.ts';
import { isUserArtistMember, recordEvidenceFileMetadata } from '@/lib/data-service.ts';
import { createSignedEvidenceUploadUrl } from '@/lib/storage.ts';
import { sanitizePlainText, validateEvidenceMetadata } from '@/lib/validation.ts';

export const dynamic = 'force-dynamic';

interface EvidenceUploadBody {
  artistId?: string;
  applicationId?: string | null;
  type?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  checksum?: string;
  retentionDays?: number;
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const session = getSessionFromRequest(request);
  if (!session) {
    return jsonError(401, 'UNAUTHENTICATED', 'Authentication required.', { requestId });
  }

  let body: EvidenceUploadBody;
  try {
    body = (await request.json()) as EvidenceUploadBody;
  } catch {
    return jsonError(400, 'INVALID_JSON', 'Request body must be valid UTF-8 JSON.', { requestId });
  }

  const artistId = sanitizePlainText(body.artistId ?? '', 64);
  const type = sanitizePlainText(body.type ?? 'spotify_for_artists', 64);
  if (!artistId) {
    return jsonError(400, 'VALIDATION_ERROR', 'artistId is required.', { requestId });
  }

  const guard = await requireArtistAccessOrAdminMfa(session, artistId, isUserArtistMember);
  if (!guard.ok) {
    return jsonError(guard.status, guard.code, guard.message, { requestId });
  }

  const metaCheck = validateEvidenceMetadata({
    fileName: body.fileName ?? '',
    mimeType: body.mimeType ?? '',
    sizeBytes: Number(body.sizeBytes),
    checksum: body.checksum ?? ''
  });

  if (!metaCheck.ok) {
    return jsonError(400, 'INVALID_EVIDENCE_FILE', 'Evidence file failed security validation.', {
      requestId,
      details: metaCheck.issues
    });
  }

  const signed = await createSignedEvidenceUploadUrl({
    artistId,
    fileName: body.fileName!,
    mimeType: body.mimeType!,
    sizeBytes: Number(body.sizeBytes),
    checksum: body.checksum!,
    retentionDays: body.retentionDays
  });

  const persisted = await recordEvidenceFileMetadata({
    artistId,
    applicationId: body.applicationId ?? null,
    type,
    storageKey: signed.storageKey,
    mimeType: body.mimeType!.trim().toLowerCase(),
    sizeBytes: Number(body.sizeBytes),
    checksum: body.checksum!.trim().toLowerCase(),
    uploadedBy: guard.session.userId,
    retentionUntil: signed.retentionUntil
  });

  await writeAuditLog({
    actorUserId: guard.session.userId,
    action: 'evidence.upload_url_issued',
    entityType: 'evidence_file',
    entityId: persisted.id,
    after: {
      artistId,
      type,
      mimeType: body.mimeType,
      sizeBytes: Number(body.sizeBytes),
      retentionUntil: signed.retentionUntil
    },
    ipHash: hashClientIp(request),
    requestId
  });

  return jsonOk(
    {
      evidenceFileId: persisted.id,
      upload: signed
    },
    { status: 201, requestId, cacheControl: 'no-store' }
  );
}
