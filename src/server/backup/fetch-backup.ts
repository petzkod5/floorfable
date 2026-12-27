import { createWriteStream } from "node:fs";
import { rename } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { readStorageSettings } from "../storage-settings.ts";
import { createBucket } from "../storage.ts";
import { DUMP_FILE, parseList } from "./backup-list.ts";
import type { BackupList, ListedPicture } from "./backup-list.ts";
import { decrypt, decryptStream, publicKeyOf, readPrivateKey } from "./encryption.ts";
import { FileStore } from "./file-store.ts";
import { inParallel } from "./in-parallel.ts";
import { backupFolder, dumpPath, keyFolderOf, listPath, pictureFolder, toBackupPlace } from "./places.ts";

type Source = { backups: FileStore; privateKey: string; keyFolder: string };

export async function fetchBackup(folder: string, wanted: string | null): Promise<BackupList> {
  const privateKey = readPrivateKey();
  const appStorage = readStorageSettings();
  const backups = new FileStore(readStorageSettings("BACKUP_S3"));
  const pictures = new FileStore(appStorage);
  try {
    const source = { backups, privateKey, keyFolder: keyFolderOf(await publicKeyOf(privateKey)) };
    const list = await chooseBackup(source, wanted);
    await createBucket(appStorage);
    await fetchPictures(source, list, pictures);
    await fetchDump(source, list, folder);
    return list;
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
  const chosen = wanted === null ? taken.at(-1) : taken.find((time) => time === wanted);
  if (chosen === undefined) {
    throw new Error("There's no such backup for this BACKUP_PRIVATE_KEY.");
  }
  const file = await backups.open(listPath(keyFolder, new Date(chosen)));
  return parseList(await file.transformToByteArray());
}

async function fetchPictures(source: Source, { pictures: listed }: BackupList, pictures: FileStore): Promise<void> {
  const there = await pictures.list();
  const missing = listed.filter(({ key, size }) => there.get(key) !== size);
  await inParallel(missing, async (picture) => fetchPicture(source, picture, pictures));
}

async function fetchPicture(source: Source, { key, size }: ListedPicture, pictures: FileStore): Promise<void> {
  const { backups, privateKey, keyFolder } = source;
  const encrypted = await backups.readIfThere(pictureFolder(keyFolder) + key);
  if (encrypted === null) {
    console.error(`The picture ${key} isn't in the backup.`);
    return;
  }
  const content = await decryptIfWhole(encrypted, privateKey);
  if (content?.byteLength !== size) {
    console.error(`The picture ${key} is damaged in the backup.`);
    return;
  }
  await pictures.write(key, { content, size });
}

async function decryptIfWhole(encrypted: Uint8Array, privateKey: string): Promise<Uint8Array | null> {
  try {
    return await decrypt(encrypted, privateKey);
  } catch {
    return null;
  }
}

async function fetchDump(source: Source, { takenAt }: BackupList, folder: string): Promise<void> {
  const { backups, privateKey, keyFolder } = source;
  const file = await backups.open(dumpPath(keyFolder, takenAt));
  const dump = await decryptStream(
    file.transformToWebStream().pipeThrough(new TransformStream<Uint8Array, Uint8Array>()),
    privateKey,
  );
  const unfinished = path.join(folder, `${DUMP_FILE}.unfinished`);
  await pipeline(Readable.from(dump), createWriteStream(unfinished, { mode: 0o600 }));
  await rename(unfinished, path.join(folder, DUMP_FILE));
}
