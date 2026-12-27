import { findAddress, findSetting, requireSetting } from "./env.ts";

export type StorageSettings = {
  endpoint: string | null;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export function readStorageSettings(names: "S3" | "BACKUP_S3" = "S3"): StorageSettings {
  return {
    endpoint: findAddress(`${names}_ENDPOINT`),
    region: findSetting(`${names}_REGION`) ?? "us-east-1",
    bucket: requireSetting(`${names}_BUCKET`),
    accessKeyId: requireSetting(`${names}_ACCESS_KEY_ID`),
    secretAccessKey: requireSetting(`${names}_SECRET_ACCESS_KEY`),
  };
}
