import { createHash } from "node:crypto";

import { DUMP_FILE, LIST_FILE } from "./backup-list.ts";

export type BackupPlace = { path: string; keyFolder: string; takenAt: Date; isList: boolean };

const KEY_FOLDER_LENGTH = 16;
const PICTURE = /^[\da-f]{16}\/pictures\/[\da-f-]{36}$/u;
const BACKUP = /^(?<keyFolder>[\da-f]{16})\/backups\/(?<takenAt>\d{4}-\d{2}-\d{2}T[\d:.]+Z)\/(?<file>[a-z.]+)$/u;

export function keyFolderOf(publicKey: string): string {
  return createHash("sha256").update(publicKey).digest("hex").slice(0, KEY_FOLDER_LENGTH);
}

export function pictureFolder(keyFolder: string): string {
  return `${keyFolder}/pictures/`;
}

export function backupFolder(keyFolder: string): string {
  return `${keyFolder}/backups/`;
}

export function dumpPath(keyFolder: string, takenAt: Date): string {
  return `${backupFolder(keyFolder)}${takenAt.toISOString()}/${DUMP_FILE}.age`;
}

export function listPath(keyFolder: string, takenAt: Date): string {
  return `${backupFolder(keyFolder)}${takenAt.toISOString()}/${LIST_FILE}`;
}

export function isPicture(path: string): boolean {
  return PICTURE.test(path);
}

export function toBackupPlace(path: string): BackupPlace[] {
  const { keyFolder, takenAt, file } = BACKUP.exec(path)?.groups ?? {};
  return keyFolder === undefined || takenAt === undefined
    ? []
    : [{ path, keyFolder, takenAt: new Date(takenAt), isList: file === LIST_FILE }];
}
