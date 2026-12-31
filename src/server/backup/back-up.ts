import { openAsBlob } from "node:fs";
import { Readable } from "node:stream";

import { readStorageSettings } from "../storage-settings.ts";
import type { BackupList, ListedPicture } from "./backup-list.ts";
import { deleteOldBackups } from "./delete-old-backups.ts";
import { encryptedSize, encryptStream, readPublicKey } from "./encryption.ts";
import { FileStore } from "./file-store.ts";
import type { FileSizes } from "./file-store.ts";
import { inParallel } from "./in-parallel.ts";
import { noteGoodBackup } from "./last-backup.ts";
import { oneAtATime } from "./one-at-a-time.ts";
import { backupFolder, dumpPath, keyFolderOf, listPath, pictureFolder } from "./places.ts";
import { sealedSize, sealPicture } from "./sealed-picture.ts";
import { withDump } from "./take-dump.ts";
import type { TakenDump } from "./take-dump.ts";

type Places = { pictures: FileStore; backups: FileStore; publicKey: string; keyFolder: string };
type GoodBackup = { list: BackupList; problemWithOld: Error | null };

export async function backUp(folder: string): Promise<GoodBackup> {
  return oneAtATime(async () => withDump(folder, async (dump) => withPlaces(async (places) => keep(dump, places))));
}

async function withPlaces<Result>(work: (places: Places) => Promise<Result>): Promise<Result> {
  const publicKey = readPublicKey();
  const pictures = new FileStore(readStorageSettings());
  const backups = new FileStore(readStorageSettings("BACKUP_S3"));
  try {
    return await work({ pictures, backups, publicKey, keyFolder: keyFolderOf(publicKey) });
  } finally {
    pictures.close();
    backups.close();
  }
}

async function keep(dump: TakenDump, places: Places): Promise<GoodBackup> {
  const { list } = dump;
  const { backups, keyFolder } = places;
  const missing = findMissing(list, await listPictures(places), places);
  await inParallel(missing, async (picture) => copyPicture(picture, places));
  refuseIncomplete(findMissing(list, await listPictures(places), places));
  await keepDump(dump, places);
  await backups.write(listPath(keyFolder, list.takenAt), {
    content: dump.listContent,
    size: dump.listContent.byteLength,
  });
  await noteGoodBackup(list.takenAt);
  return { list, problemWithOld: await tryToDeleteOld(backups) };
}

async function tryToDeleteOld(backups: FileStore): Promise<Error | null> {
  try {
    await deleteOldBackups(backups);
    return null;
  } catch (error) {
    return new Error("Not every old backup could be deleted.", { cause: error });
  }
}

async function listPictures({ backups, keyFolder }: Places): Promise<FileSizes> {
  return backups.list(pictureFolder(keyFolder));
}

function findMissing({ pictures }: BackupList, there: FileSizes, places: Places): ListedPicture[] {
  const folder = pictureFolder(places.keyFolder);
  return pictures.filter(({ key, size }) => there.get(folder + key) !== sealedSize(size, places.publicKey));
}

async function copyPicture({ key, size }: ListedPicture, places: Places): Promise<void> {
  const picture = await places.pictures.readIfThere(key);
  if (picture?.byteLength === size) {
    const content = await sealPicture(key, picture, places.publicKey);
    await places.backups.write(pictureFolder(places.keyFolder) + key, { content, size: content.byteLength });
  }
}

function refuseIncomplete(missing: ListedPicture[]): void {
  if (missing.length > 0) {
    const names = missing.map(({ key }) => key).join("\n");
    throw new Error(`This backup isn't good. ${missing.length} pictures are missing or have the wrong size:\n${names}`);
  }
}

async function keepDump({ list, dumpFile }: TakenDump, { backups, publicKey, keyFolder }: Places): Promise<void> {
  const place = dumpPath(keyFolder, list.takenAt);
  const file = await openAsBlob(dumpFile);
  const encrypted = await encryptStream(file.stream(), publicKey);
  const size = encryptedSize(file.size, publicKey);
  await backups.write(place, { content: Readable.from(encrypted, { objectMode: false }), size });
  const there = await backups.list(backupFolder(keyFolder));
  if (there.get(place) !== size) {
    throw new Error("This backup isn't good. The dump of the database didn't arrive whole.");
  }
}
