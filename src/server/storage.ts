import type { Readable } from "node:stream";

import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import type { GetObjectCommandOutput } from "@aws-sdk/client-s3";

import { giveUpAfter } from "./give-up-after.ts";
import { readStorageSettings } from "./storage-settings.ts";
import type { StorageSettings } from "./storage-settings.ts";

export type Store = { client: S3Client; bucket: string };
type NewFile = { content: Readable | Uint8Array; size: number; type: string };
type SmallFile = { content: Uint8Array; type: string };
type StoredFile = NonNullable<GetObjectCommandOutput["Body"]>;

const CONNECTING_MS = 3000;
const LONGEST_WAIT_MS = 10_000;
const SILENCE_MS = 35_000;
const TRIES = 2;
const CONNECTIONS = { maxSockets: 1000 };

let opened: Store | null = null;

export class StorageError extends Error {
  override name = "StorageError";
}

export async function storeFile(key: string, file: NewFile, signal: AbortSignal): Promise<void> {
  try {
    await putFile(key, file, signal);
  } catch (error) {
    throw storageFailed(error);
  }
}

export async function storeBytes(key: string, { content, type }: SmallFile, reader: AbortSignal): Promise<void> {
  await inTime(reader, async (signal) => putFile(key, { content, size: content.byteLength, type }, signal));
}

export async function openFile(key: string, reader: AbortSignal): Promise<StoredFile> {
  return inTime(reader, async (signal) => getFile(key, signal));
}

export async function readFile(key: string, reader: AbortSignal): Promise<Uint8Array> {
  return inTime(reader, async (signal) => {
    const file = await getFile(key, signal);
    return file.transformToByteArray();
  });
}

export async function deleteFile(key: string): Promise<void> {
  const { client, bucket } = currentStore();
  await inTime(new AbortController().signal, async (signal) => {
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: signal });
  });
}

export async function checkStorage(): Promise<void> {
  const { client, bucket } = currentStore();
  await inTime(new AbortController().signal, async (signal) => {
    await client.send(new HeadBucketCommand({ Bucket: bucket }), { abortSignal: signal });
  });
}

async function putFile(key: string, { content, size, type }: NewFile, signal: AbortSignal): Promise<void> {
  const { client, bucket } = currentStore();
  const file = { Bucket: bucket, Key: key, Body: content, ContentLength: size, ContentType: type };
  await client.send(new PutObjectCommand(file), { abortSignal: signal });
}

async function getFile(key: string, signal: AbortSignal): Promise<StoredFile> {
  const { client, bucket } = currentStore();
  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  const { Body: file } = await client.send(command, { abortSignal: signal });
  if (!file) {
    throw new Error("A file came back without its content.");
  }
  return file;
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

export function openStore({ endpoint, region, bucket, ...credentials }: StorageSettings): Store {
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
      httpAgent: CONNECTIONS,
      httpsAgent: CONNECTIONS,
    },
  });
  return { client, bucket };
}

async function inTime<Result>(reader: AbortSignal, work: (signal: AbortSignal) => Promise<Result>): Promise<Result> {
  const giveUp = new AbortController();
  const signal = AbortSignal.any([reader, giveUp.signal]);
  try {
    return await giveUpAfter(LONGEST_WAIT_MS, work(signal), () => new Error("The storage took too long."));
  } catch (error) {
    giveUp.abort();
    reader.throwIfAborted();
    throw storageFailed(error);
  }
}

function storageFailed(cause: unknown): StorageError {
  return new StorageError("The storage for pictures can't be used right now.", { cause });
}
