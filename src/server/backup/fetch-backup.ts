import { createWriteStream } from "node:fs";
import { rename, rm } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { readStorageSettings } from "../storage-settings.ts";
import { createBucket } from "../storage.ts";
import { DUMP_FILE, parseList } from "./backup-list.ts";
import type { BackupList } from "./backup-list.ts";
import { decryptStream, publicKeyOf, readPrivateKey } from "./encryption.ts";
import { fetchPictures } from "./fetch-pictures.ts";
import type { Source } from "./fetch-pictures.ts";
import { FileStore } from "./file-store.ts";
import { backupFolder, dumpPath, keyFolderOf, listPath, toBackupPlace } from "./places.ts";

type FetchedBackup = { takenAt: Date; listed: number; fetched: number };

const UNFINISHED_FILE = `${DUMP_FILE}.unfinished`;

export async function fetchBackup(folder: string, wanted: string | null): Promise<FetchedBackup> {
  await removeEarlier(folder);
  const privateKey = readPrivateKey();
  const appStorage = readStorageSettings();
  const backups = new FileStore(readStorageSettings("BACKUP_S3"));
  const pictures = new FileStore(appStorage);
  try {
    const source = { backups, privateKey, keyFolder: keyFolderOf(await publicKeyOf(privateKey)) };
    const list = await chooseBackup(source, wanted);
    await createBucket(appStorage);
    const lost = await fetchPictures(source, list, pictures);
    await fetchDump(source, list, folder);
    const listed = list.pictures.length;
    return { takenAt: list.takenAt, listed, fetched: listed - lost };
  } finally {
    backups.close();
    pictures.close();
  }
}

async function chooseBackup({ backups, keyFolder }: Source, wanted: string | null): Promise<BackupList> {
  const files = await backups.list(backupFolder(keyFolder));
  const taken = [...files.keys()]
    .flatMap((file) => toBackupPlace(file))
    .filter(({ isList }) => isList)
    .map(({ takenAt }) => takenAt.toISOString())
    .toSorted();
  console.info(`Backups for this key: ${taken.join(", ") || "none"}.`);
  const now = new Date().toISOString();
  const chosen = wanted === null ? taken.findLast((time) => time <= now) : taken.find((time) => time === wanted);
  if (chosen === undefined) {
    throw new Error(
      "There's no such backup for this BACKUP_PRIVATE_KEY. One from the future is only taken by its time.",
    );
  }
  const file = await backups.open(listPath(keyFolder, new Date(chosen)));
  return parseList(await file.transformToByteArray());
}

async function removeEarlier(folder: string): Promise<void> {
  const names = [DUMP_FILE, UNFINISHED_FILE];
  await Promise.all(names.map(async (name) => rm(path.join(folder, name), { force: true })));
}

async function fetchDump(source: Source, { takenAt }: BackupList, folder: string): Promise<void> {
  const { backups, privateKey, keyFolder } = source;
  const file = await backups.open(dumpPath(keyFolder, takenAt));
  const dump = await decryptStream(
    file.transformToWebStream().pipeThrough(new TransformStream<Uint8Array, Uint8Array>()),
    privateKey,
  );
  const unfinished = path.join(folder, UNFINISHED_FILE);
  await pipeline(Readable.from(dump), createWriteStream(unfinished, { mode: 0o600 }));
  await rename(unfinished, path.join(folder, DUMP_FILE));
}
