import type { Readable } from "node:stream";

import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import type { GetObjectCommandOutput } from "@aws-sdk/client-s3";

import { readStorageSettings } from "./storage-settings.ts";
import type { StorageSettings } from "./storage-settings.ts";

type Store = { client: S3Client; bucket: string };
type NewFile = { content: Readable | Uint8Array; size: number; type: string };
type StoredFile = NonNullable<GetObjectCommandOutput["Body"]>;

const CONNECTING_MS = 3000;
const ANSWERING_MS = 15_000;
const SILENCE_MS = 35_000;
const TRIES = 2;
const CONNECTIONS = { maxSockets: 1000 };

let opened: Store | null = null;

export class StorageError extends Error {
  override name = "StorageError";
}

export async function storeFile(key: string, { content, size, type }: NewFile, signal: AbortSignal): Promise<void> {
  const { client, bucket } = currentStore();
  const file = { Bucket: bucket, Key: key, Body: content, ContentLength: size, ContentType: type };
  await explain(async () => client.send(new PutObjectCommand(file), { abortSignal: signal }));
}

export async function openFile(key: string): Promise<StoredFile> {
  const { client, bucket } = currentStore();
  return explain(async () => {
    const { Body: file } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }), {
      requestTimeout: ANSWERING_MS,
    });
    if (!file) {
      throw new Error("A file came back without its content.");
    }
    return file;
  });
}

export async function readFile(key: string): Promise<Uint8Array> {
  const file = await openFile(key);
  return explain(async () => file.transformToByteArray());
}

export async function createBucket(settings: StorageSettings): Promise<void> {
  const { client, bucket } = openStore(settings);
  try {
    if (!(await hasBucket(client, bucket))) {
      await client.send(new CreateBucketCommand({ Bucket: bucket }));
    }
  } catch (error) {
    throw new StorageError(`The bucket "${bucket}" can't be used or made. Check the settings that start with S3_.`, {
      cause: error,
    });
  } finally {
    client.destroy();
  }
}

async function hasBucket(client: S3Client, bucket: string): Promise<boolean> {
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    return true;
  } catch (error) {
    if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) {
      return false;
    }
    throw error;
  }
}

function currentStore(): Store {
  opened ??= openStore(readStorageSettings());
  return opened;
}

function openStore({ endpoint, region, bucket, ...credentials }: StorageSettings): Store {
  const client = new S3Client({
    region,
    credentials,
    ...(endpoint !== null && { endpoint, forcePathStyle: true }),
    requestChecksumCalculation: "WHEN_REQUIRED",
    expectContinueHeader: true,
    maxAttempts: TRIES,
    requestHandler: {
      connectionTimeout: CONNECTING_MS,
      socketTimeout: SILENCE_MS,
      throwOnRequestTimeout: true,
      httpAgent: CONNECTIONS,
      httpsAgent: CONNECTIONS,
    },
  });
  return { client, bucket };
}

async function explain<Result>(work: () => Promise<Result>): Promise<Result> {
  try {
    return await work();
  } catch (error) {
    throw new StorageError("The storage for pictures can't be used right now.", { cause: error });
  }
}
