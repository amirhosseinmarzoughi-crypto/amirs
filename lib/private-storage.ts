import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  GetObjectCommand,
  S3Client
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const PRIVATE_BUCKET = "tanora-private";
export const MAX_PROGRESS_PHOTO_BYTES = 10 * 1024 * 1024;
const URL_TTL_SECONDS = 300;

let cachedClient: S3Client | null = null;

export class PrivateStorageNotConfiguredError extends Error {
  constructor() {
    super("فضای خصوصی فایل هنوز به سایت متصل نشده است.");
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

export async function createPrivateUploadUrl(objectKey: string, contentType: string) {
  const client = storageClient();
  return getSignedUrl(client, new PutObjectCommand({
    Bucket: PRIVATE_BUCKET,
    Key: objectKey,
    ContentType: contentType
  }), {
    expiresIn: URL_TTL_SECONDS,
    signableHeaders: new Set(["content-type"])
  });
}

export async function inspectPrivateObject(objectKey: string) {
  const client = storageClient();
  const result = await client.send(new HeadObjectCommand({
    Bucket: PRIVATE_BUCKET,
    Key: objectKey
  }));
  return {
    contentType: result.ContentType || null,
    byteSize: result.ContentLength ?? null
  };
}

export async function createPrivateDownloadUrl(objectKey: string) {
  const client = storageClient();
  return getSignedUrl(client, new GetObjectCommand({
    Bucket: PRIVATE_BUCKET,
    Key: objectKey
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

export function isOwnedProgressKey(objectKey: string, userId: string) {
  return objectKey.startsWith(`progress/${userId}/`) &&
    /^progress\/[^/]+\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(objectKey);
}
