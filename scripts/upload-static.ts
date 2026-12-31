import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";

import { findSetting, requireSetting } from "../src/server/env.ts";

const STATIC_FOLDER = ".next/static";
const IMMUTABLE = "public, max-age=31536000, immutable";
const CONTENT_TYPES = new Map([
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".woff2", "font/woff2"],
  [".woff", "font/woff"],
  [".jpg", "image/jpeg"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"],
  [".gif", "image/gif"],
  [".ico", "image/x-icon"],
  [".json", "application/json"],
  [".txt", "text/plain; charset=utf-8"],
  [".map", "application/json"],
  [".ts", "video/mp2t"],
  [".wasm", "application/wasm"],
]);

const bucket = findSetting("STATIC_S3_BUCKET") ?? "floorfable-static";
const endpoint = findSetting("S3_ENDPOINT") ?? null;
const client = new S3Client({
  region: findSetting("S3_REGION") ?? "us-east-1",
  credentials: {
    accessKeyId: requireSetting("S3_ACCESS_KEY_ID"),
    secretAccessKey: requireSetting("S3_SECRET_ACCESS_KEY"),
  },
  ...(endpoint !== null && { endpoint, forcePathStyle: true }),
});

await makeBucket();
await allowPublicReading();
const files = await listFiles(STATIC_FOLDER);
await Promise.all(files.map(async (file) => upload(file)));
console.info(`Uploaded ${files.length} files from ${STATIC_FOLDER} to ${bucket}. Nothing was deleted.`);
client.destroy();

async function makeBucket(): Promise<void> {
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch (error) {
    if (!(error instanceof S3ServiceException) || error.$metadata.httpStatusCode !== 404) {
      throw error;
    }
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
  }
}

async function allowPublicReading(): Promise<void> {
  const statement = {
    Effect: "Allow",
    Principal: "*",
    Action: ["s3:GetObject"],
    Resource: [`arn:aws:s3:::${bucket}/_next/static/*`],
  };
  const Policy = JSON.stringify({ Version: "2012-10-17", Statement: [statement] });
  await client.send(new PutBucketPolicyCommand({ Bucket: bucket, Policy }));
}

async function listFiles(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
}

async function upload(file: string): Promise<void> {
  const Body = await readFile(file);
  const extension = path.extname(file);
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: file
        .split(path.sep)
        .join("/")
        .replace(/^[.]next[/]/u, "_next/"),
      Body,
      ContentLength: Body.byteLength,
      ContentType: CONTENT_TYPES.get(extension) ?? "application/octet-stream",
      CacheControl: IMMUTABLE,
    }),
  );
}
