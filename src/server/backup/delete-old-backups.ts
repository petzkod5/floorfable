import { parseList } from "./backup-list.ts";
import type { FileStore } from "./file-store.ts";
import { inParallel } from "./in-parallel.ts";
import { isPicture, pictureFolder, toBackupPlace } from "./places.ts";
import type { BackupPlace } from "./places.ts";

const KEPT_MS = 14 * 24 * 60 * 60_000;
const ALWAYS_KEPT = 3;

export async function deleteOldBackups(backups: FileStore): Promise<void> {
  const files = await backups.list();
  const paths = [...files.keys()];
  const places = paths.flatMap((path) => toBackupPlace(path));
  const oldest = Date.now() - KEPT_MS;
  const newest = findNewest(places);
  const isOld = ({ takenAt }: BackupPlace): boolean => takenAt.getTime() < oldest && !newest.has(takenAt.getTime());
  const wanted = await findWanted(
    backups,
    places.filter((place) => place.isList && !isOld(place)),
  );
  const old = places.filter((place) => isOld(place));
  await deleteAll(backups, pathsOf(old.filter(({ isList }) => isList)));
  await deleteAll(backups, pathsOf(old.filter(({ isList }) => !isList)));
  await deleteAll(
    backups,
    paths.filter((path) => isPicture(path) && !wanted.has(path)),
  );
}

function findNewest(places: BackupPlace[]): Set<number> {
  const times = places.filter(({ isList }) => isList).map(({ takenAt }) => takenAt.getTime());
  return new Set(times.toSorted((first, second) => second - first).slice(0, ALWAYS_KEPT));
}

async function findWanted(backups: FileStore, lists: BackupPlace[]): Promise<Set<string>> {
  const wanted = new Set<string>();
  await inParallel(lists, async ({ path, keyFolder }) => {
    const file = await backups.open(path);
    for (const { key } of parseList(await file.transformToByteArray()).pictures) {
      wanted.add(pictureFolder(keyFolder) + key);
    }
  });
  return wanted;
}

function pathsOf(places: BackupPlace[]): string[] {
  return places.map(({ path }) => path);
}

async function deleteAll(backups: FileStore, paths: string[]): Promise<void> {
  await inParallel(paths, async (path) => backups.delete(path));
}
