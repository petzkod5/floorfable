import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  NoSuchKey,
  PutBucketCorsCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";

import type { StorageConfig } from "./config.ts";

export type ImageStorage = {
  put: (key: string, body: Buffer, contentType: string) => Promise<void>;
};

export type PrivateStorage = {
  putPrivate: (key: string, body: Buffer, contentType: string) => Promise<void>;
  getPrivate: (key: string) => Promise<Buffer | null>;
};

type StoredFile = { Key: string; Body: Buffer; ContentType: string; CacheControl: string };

const CORS_MAX_AGE_SECONDS = 86_400;

export class S3Storage implements ImageStorage, PrivateStorage {
  private readonly client: S3Client;
  private readonly config: StorageConfig;

  constructor(config: StorageConfig) {
    const { endpoint, region, accessKeyId, secretAccessKey } = config;
    this.config = config;
    this.client = new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
      ...(endpoint === null ? {} : { endpoint, forcePathStyle: true }),
    });
  }

  async prepareBucket(): Promise<void> {
    await this.createBucketIfMissing();
    await this.allowOtherSites();
    await this.allowPublicReading();
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    const CacheControl = "public, max-age=31536000, immutable";
    await this.send({ Key: key, Body: body, ContentType: contentType, CacheControl });
  }

  async putPrivate(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.send({ Key: key, Body: body, ContentType: contentType, CacheControl: "private, no-store" });
  }

  async getPrivate(key: string): Promise<Buffer | null> {
    try {
      const { Body: body } = await this.client.send(new GetObjectCommand({ Bucket: this.config.bucket, Key: key }));
      return body ? Buffer.from(await body.transformToByteArray()) : null;
    } catch (error) {
      if (error instanceof NoSuchKey) {
        return null;
      }
      throw error;
    }
  }

  close(): void {
    this.client.destroy();
  }

  private async send(file: StoredFile): Promise<void> {
    await this.client.send(new PutObjectCommand({ Bucket: this.config.bucket, ...file }));
  }

  private async createBucketIfMissing(): Promise<void> {
    const target = { Bucket: this.config.bucket };
    try {
      await this.client.send(new HeadBucketCommand(target));
    } catch (error) {
      if (!(error instanceof S3ServiceException) || error.$metadata.httpStatusCode !== 404) {
        throw error;
      }
      await this.client.send(new CreateBucketCommand(target));
    }
  }

  private async allowOtherSites(): Promise<void> {
    const rule = {
      AllowedMethods: ["GET", "HEAD"],
      AllowedOrigins: this.config.corsOrigins,
      AllowedHeaders: ["*"],
      ExposeHeaders: ["ETag"],
      MaxAgeSeconds: CORS_MAX_AGE_SECONDS,
    };
    await this.client.send(
      new PutBucketCorsCommand({ Bucket: this.config.bucket, CORSConfiguration: { CORSRules: [rule] } }),
    );
  }

  private async allowPublicReading(): Promise<void> {
    const { bucket } = this.config;
    const statement = {
      Effect: "Allow",
      Principal: "*",
      Action: ["s3:GetObject"],
      Resource: [`arn:aws:s3:::${bucket}/images/*`],
    };
    const policy = JSON.stringify({ Version: "2012-10-17", Statement: [statement] });
    await this.client.send(new PutBucketPolicyCommand({ Bucket: bucket, Policy: policy }));
  }
}
