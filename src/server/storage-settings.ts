import { findAddress, findSetting, requireSetting } from "./env.ts";

export type StorageSettings = {
  endpoint: string | null;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export function readStorageSettings(): StorageSettings {
  return {
    endpoint: findAddress("S3_ENDPOINT"),
    region: findSetting("S3_REGION") ?? "us-east-1",
    bucket: requireSetting("S3_BUCKET"),
    accessKeyId: requireSetting("S3_ACCESS_KEY_ID"),
    secretAccessKey: requireSetting("S3_SECRET_ACCESS_KEY"),
  };
}
