import type { BackupList, ListedPicture } from "./backup-list.ts";
import type { FileStore } from "./file-store.ts";
import { inParallel } from "./in-parallel.ts";
import { pictureFolder } from "./places.ts";
import { openPicture } from "./sealed-picture.ts";

export type Source = { backups: FileStore; privateKey: string; keyFolder: string };

export async function fetchPictures(
  source: Source,
  { pictures: listed }: BackupList,
  pictures: FileStore,
): Promise<number> {
  const there = await pictures.list();
  const missing = listed.filter(({ key, size }) => there.get(key) !== size);
  let lost = 0;
  await inParallel(missing, async (picture) => {
    const isFetched = await fetchPicture(source, picture, pictures);
    lost += isFetched ? 0 : 1;
  });
  return lost;
}

async function fetchPicture(source: Source, { key, size }: ListedPicture, pictures: FileStore): Promise<boolean> {
  const { backups, privateKey, keyFolder } = source;
  const encrypted = await backups.readIfThere(pictureFolder(keyFolder) + key);
  if (encrypted === null) {
    console.error(`The picture ${key} isn't in the backup.`);
    return false;
  }
  const content = await openPicture(key, encrypted, privateKey);
  if (content?.byteLength !== size) {
    console.error(`The picture ${key} is damaged in the backup.`);
    return false;
  }
  await pictures.write(key, { content, size });
  return true;
}
