import { z } from "zod";

const DATABASE = "floorfable";
const VERSION = 1;
const PHOTOS = "photos";
export const MAX_PHOTOS = 20;

const savedPhotoSchema = z.object({ id: z.number(), takenAt: z.number(), picture: z.instanceof(Blob) });
export type SavedPhoto = z.infer<typeof savedPhotoSchema>;

export async function savePhoto(picture: Blob): Promise<boolean> {
  try {
    await withPhotos("readwrite", (photos) => {
      photos.add({ takenAt: Date.now(), picture });
      dropOldest(photos);
    });
    return true;
  } catch (error) {
    console.warn("The photo can't be kept in this browser.", error);
    return false;
  }
}

export async function listPhotos(): Promise<SavedPhoto[]> {
  const request = await withPhotos("readonly", (photos) => photos.getAll());
  return z.array(savedPhotoSchema).parse(request.result).toReversed();
}

export async function deletePhoto(id: number): Promise<void> {
  await withPhotos("readwrite", (photos) => photos.delete(id));
}

function dropOldest(photos: IDBObjectStore): void {
  const request = photos.getAllKeys();
  request.addEventListener("success", () => {
    for (const id of request.result.slice(0, -MAX_PHOTOS)) {
      photos.delete(id);
    }
  });
}

async function withPhotos<Result>(mode: IDBTransactionMode, work: (photos: IDBObjectStore) => Result): Promise<Result> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(PHOTOS, mode);
    const { promise, resolve, reject } = Promise.withResolvers<null>();
    transaction.addEventListener("complete", () => resolve(null));
    transaction.addEventListener("abort", () => reject(transaction.error ?? new Error("The photos can't be reached.")));
    const result = work(transaction.objectStore(PHOTOS));
    await promise;
    return result;
  } finally {
    database.close();
  }
}

async function openDatabase(): Promise<IDBDatabase> {
  const { promise, resolve, reject } = Promise.withResolvers<IDBDatabase>();
  const request = indexedDB.open(DATABASE, VERSION);
  request.addEventListener("upgradeneeded", () => {
    request.result.createObjectStore(PHOTOS, { keyPath: "id", autoIncrement: true });
  });
  request.addEventListener("success", () => resolve(request.result));
  request.addEventListener("error", () => reject(request.error ?? new Error("The photos can't be opened.")));
  return promise;
}
