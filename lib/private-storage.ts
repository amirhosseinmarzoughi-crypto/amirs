import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const PRIVATE_BUCKET = "tanora-private";
export const MAX_PROGRESS_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_PROGRAM_PDF_BYTES = 20 * 1024 * 1024;
const URL_TTL_SECONDS = 300;

let cachedClient: S3Client | null = null;

export class PrivateStorageNotConfiguredError extends Error {
  constructor() {
    super("Private storage is not configured on the Worker.");
    this.name = "PrivateStorageNotConfiguredError";
  }
}

function storageClient() {
  const endpoint = process.env.NEON_STORAGE_ENDPOINT;
  const region = process.env.NEON_STORAGE_REGION;
  const accessKeyId = process.env.NEON_STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.NEON_STORAGE_SECRET_ACCESS_KEY;

  if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
    throw new PrivateStorageNotConfiguredError();
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      endpoint,
      region,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey }
    });
  }
  return cachedClient;
}

export function isPrivateStorageConfigured() {
  return Boolean(
    process.env.NEON_STORAGE_ENDPOINT &&
    process.env.NEON_STORAGE_REGION &&
    process.env.NEON_STORAGE_ACCESS_KEY_ID &&
    process.env.NEON_STORAGE_SECRET_ACCESS_KEY
  );
}

export async function putPrivateObject(objectKey: string, body: Uint8Array, contentType: string) {
  const client = storageClient();
  await client.send(new PutObjectCommand({
    Bucket: PRIVATE_BUCKET,
    Key: objectKey,
    Body: body,
    ContentType: contentType,
    ContentLength: body.byteLength
  }));
}

export async function createPrivateDownloadUrl(objectKey: string, disposition: "inline" | "attachment" = "inline", fileName?: string) {
  const client = storageClient();
  return getSignedUrl(client, new GetObjectCommand({
    Bucket: PRIVATE_BUCKET,
    Key: objectKey,
    ResponseCacheControl: "private, no-store",
    ResponseContentDisposition: fileName ? `${disposition}; filename="${fileName}"` : disposition
  }), { expiresIn: URL_TTL_SECONDS });
}

export async function deletePrivateObject(objectKey: string) {
  const client = storageClient();
  await client.send(new DeleteObjectCommand({
    Bucket: PRIVATE_BUCKET,
    Key: objectKey
  }));
}

export function privateObjectKey(userId: string, extension: string) {
  return `progress/${userId}/${crypto.randomUUID()}.${extension}`;
}

export const progressPhotoExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
};

export function isValidProgressImage(contentType: string, bytes: Uint8Array) {
  if (contentType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (contentType === "image/png") {
    return bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  }
  if (contentType === "image/webp") {
    return bytes.length >= 12 &&
      String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP";
  }
  return false;
}

export function isOwnedProgressKey(objectKey: string, userId: string) {
  return objectKey.startsWith(`progress/${userId}/`) &&
    /^progress\/[^/]+\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(objectKey);
}

export function privateProgramFileKey(programId: string) {
  return `programs/${programId}/${crypto.randomUUID()}.pdf`;
}

export function isProgramFileKey(objectKey: string, programId: string) {
  return objectKey.startsWith(`programs/${programId}/`) &&
    /^programs\/[^/]+\/[0-9a-f-]{36}\.pdf$/i.test(objectKey);
}

export function isValidPdf(bytes: Uint8Array) {
  const header = String.fromCharCode(...bytes.subarray(0, 5));
  return bytes.length >= 5 && header === "%PDF-";
}
