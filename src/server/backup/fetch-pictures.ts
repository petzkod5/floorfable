import type { BackupList, ListedPicture } from "./backup-list.ts";
import type { FileStore } from "./file-store.ts";
import { inParallel } from "./in-parallel.ts";
import { pictureFolder } from "./places.ts";
import { openPicture } from "./sealed-picture.ts";

export type Source = { backups: FileStore; privateKey: string; keyFolder: string };
type Keep = (key: string, file: { content: Uint8Array; size: number }) => Promise<void>;

export async function fetchPictures(
  source: Source,
  { pictures: listed }: BackupList,
  pictures: FileStore,
): Promise<number> {
  const there = await pictures.list();
  const missing = listed.filter(({ key, size }) => there.get(key) !== size);
  return openPictures(source, missing, async (key, file) => pictures.write(key, file));
}

export async function openPictures(source: Source, listed: ListedPicture[], keep?: Keep): Promise<number> {
  let lost = 0;
  await inParallel(listed, async ({ key, size }) => {
    const content = await openListed(source, { key, size });
    if (content === null) {
      lost += 1;
    } else {
      await keep?.(key, { content, size });
    }
  });
  return lost;
}

async function openListed(source: Source, { key, size }: ListedPicture): Promise<Uint8Array | null> {
  const { backups, privateKey, keyFolder } = source;
  const encrypted = await backups.readIfThere(pictureFolder(keyFolder) + key);
  if (encrypted === null) {
    console.error(`The picture ${key} isn't in the backup.`);
    return null;
  }
  const content = await openPicture(key, encrypted, privateKey);
  if (content?.byteLength !== size) {
    console.error(`The picture ${key} is damaged in the backup.`);
    return null;
  }
  return content;
}
