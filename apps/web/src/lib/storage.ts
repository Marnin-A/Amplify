/**
 * Cloudflare R2 (S3-compatible, EU jurisdiction) private evidence storage module.
 * Enforces MIME allowlist (PNG/JPEG/WebP/PDF, no SVG), 10 MB size cap, SHA-256
 * checksum integrity, and short-lived presigned upload/download URLs (BLUEPRINT.md §11.2).
 */

import { createHash, randomUUID } from 'node:crypto';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { validateEvidenceMetadata, type EvidenceMetadataInput } from './validation.ts';

const MIME_TO_EXT: Readonly<Record<string, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'application/pdf': 'pdf'
};

export interface SignedUploadRequest extends EvidenceMetadataInput {
  artistId: string;
  retentionDays?: number;
}

export interface SignedUploadResponse {
  storageKey: string;
  uploadUrl: string;
  expiresInSeconds: number;
  retentionUntil: string;
  requiredHeaders: {
    'Content-Type': string;
    'Content-Length': string;
    'x-amz-checksum-sha256': string;
  };
  mode: 'r2' | 'local-preview-stub';
}

function getR2Config(): {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
} | null {
  const endpoint = process.env.R2_ENDPOINT?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }
  return { endpoint, bucket, accessKeyId, secretAccessKey };
}

function createR2Client(config: NonNullable<ReturnType<typeof getR2Config>>): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey
    }
  });
}

export function sha256HexToBase64(hex: string): string {
  return Buffer.from(hex.trim(), 'hex').toString('base64');
}

export function verifyBufferSha256(data: Uint8Array | Buffer, expectedHex: string): boolean {
  const computed = createHash('sha256').update(data).digest('hex');
  return computed.toLowerCase() === expectedHex.trim().toLowerCase();
}

/**
 * Validates evidence file metadata and issues a short-lived (15 min) presigned PUT URL
 * targeting the private R2 evidence bucket.
 */
export async function createSignedEvidenceUploadUrl(
  input: SignedUploadRequest
): Promise<SignedUploadResponse> {
  const validation = validateEvidenceMetadata(input);
  if (!validation.ok) {
    const details = validation.issues.map((i) => `${i.field}: ${i.message}`).join('; ');
    throw new Error(`Evidence validation failed: ${details}`);
  }

  const normalizedMime = input.mimeType.trim().toLowerCase();
  const ext = MIME_TO_EXT[normalizedMime];
  if (!ext) {
    throw new Error(`Unsupported MIME type: ${normalizedMime}`);
  }

  const safeArtistId = input.artistId.replace(/[^a-zA-Z0-9-]/g, '');
  const storageKey = `evidence/${safeArtistId}/${randomUUID()}.${ext}`;
  const expiresInSeconds = 900; // 15 minutes
  const retentionDays = Math.min(365, Math.max(30, input.retentionDays ?? 180));
  const retentionUntil = new Date(
    Date.now() + retentionDays * 24 * 60 * 60 * 1000
  ).toISOString();
  const checksumBase64 = sha256HexToBase64(input.checksum);

  const requiredHeaders = {
    'Content-Type': normalizedMime,
    'Content-Length': String(input.sizeBytes),
    'x-amz-checksum-sha256': checksumBase64
  };

  const config = getR2Config();
  if (!config) {
    return {
      storageKey,
      uploadUrl: `https://r2-not-configured.invalid/${storageKey}`,
      expiresInSeconds,
      retentionUntil,
      requiredHeaders,
      mode: 'local-preview-stub'
    };
  }

  const client = createR2Client(config);
  const command = new PutObjectCommand({
    Bucket: config.bucket,
    Key: storageKey,
    ContentType: normalizedMime,
    ContentLength: input.sizeBytes,
    ChecksumSHA256: checksumBase64,
    Metadata: {
      'ugm-artist-id': safeArtistId,
      'ugm-retention-until': retentionUntil
    }
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: expiresInSeconds });

  return {
    storageKey,
    uploadUrl,
    expiresInSeconds,
    retentionUntil,
    requiredHeaders,
    mode: 'r2'
  };
}

/**
 * Issues a short-lived (5 min) presigned GET URL for admin/reviewer preview only.
 */
export async function createSignedEvidenceDownloadUrl(
  storageKey: string
): Promise<{ downloadUrl: string; expiresInSeconds: number; mode: 'r2' | 'local-preview-stub' }> {
  const expiresInSeconds = 300;
  const config = getR2Config();
  if (!config) {
    return {
      downloadUrl: `https://r2-not-configured.invalid/${storageKey}`,
      expiresInSeconds,
      mode: 'local-preview-stub'
    };
  }

  const client = createR2Client(config);
  const command = new GetObjectCommand({
    Bucket: config.bucket,
    Key: storageKey,
    ResponseContentDisposition: 'inline'
  });

  const downloadUrl = await getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  return { downloadUrl, expiresInSeconds, mode: 'r2' };
}
