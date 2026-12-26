import { findSetting, requireSetting } from "./env.ts";

export type StorageSettings = {
  endpoint: string | null;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export function readStorageSettings(): StorageSettings {
  const endpoint = findSetting("S3_ENDPOINT");
  if (endpoint !== null && !URL.canParse(endpoint)) {
    throw new Error("S3_ENDPOINT has to be a whole address, such as http://localhost:9000.");
  }
  return {
    endpoint,
    region: findSetting("S3_REGION") ?? "us-east-1",
    bucket: requireSetting("S3_BUCKET"),
    accessKeyId: requireSetting("S3_ACCESS_KEY_ID"),
    secretAccessKey: requireSetting("S3_SECRET_ACCESS_KEY"),
  };
}
