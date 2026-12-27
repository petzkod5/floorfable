import type { Readable } from "node:stream";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import type { GetObjectCommandOutput } from "@aws-sdk/client-s3";

import type { StorageSettings } from "../storage-settings.ts";
import { openStore } from "../storage.ts";
import type { Store } from "../storage.ts";

type NewFile = { content: Uint8Array | Readable; size: number };
type StoredFile = NonNullable<GetObjectCommandOutput["Body"]>;
export type FileSizes = Map<string, number>;

const NOT_FOUND = 404;

export class FileStore {
  readonly #store: Store;

  constructor(settings: StorageSettings) {
    this.#store = openStore(settings);
  }

  async list(folder = ""): Promise<FileSizes> {
    const sizes: FileSizes = new Map();
    try {
      await this.#listInto(sizes, folder);
    } catch (error) {
      throw new Error(`The bucket "${this.#store.bucket}" can't be used. Check that it exists, and its settings.`, {
        cause: error,
      });
    }
    return sizes;
  }

  async open(key: string): Promise<StoredFile> {
    const { client, bucket } = this.#store;
    const { Body: file } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!file) {
      throw new Error(`${key} came back without its content.`);
    }
    return file;
  }

  async readIfThere(key: string): Promise<Uint8Array | null> {
    try {
      const file = await this.open(key);
      return await file.transformToByteArray();
    } catch (error) {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === NOT_FOUND) {
        return null;
      }
      throw error;
    }
  }

  async write(key: string, { content, size }: NewFile): Promise<void> {
    const { client, bucket } = this.#store;
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: content, ContentLength: size }));
  }

  async delete(key: string): Promise<void> {
    const { client, bucket } = this.#store;
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }

  close(): void {
    this.#store.client.destroy();
  }

  async #listInto(sizes: FileSizes, folder: string, after?: string): Promise<void> {
    const { client, bucket } = this.#store;
    const command = new ListObjectsV2Command({ Bucket: bucket, Prefix: folder, ContinuationToken: after });
    const { Contents: files = [], NextContinuationToken: next } = await client.send(command);
    for (const { Key: key, Size: size } of files) {
      if (key !== undefined && size !== undefined) {
        sizes.set(key, size);
      }
    }
    if (next !== undefined) {
      await this.#listInto(sizes, folder, next);
    }
  }
}
