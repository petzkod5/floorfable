import { z } from "zod";

const DATABASE = "floorfable";
const WITHOUT_OWNERS = 1;
const VERSION = 2;
const PHOTOS = "photos";
const BY_OWNER = "ownerId";
const PATIENCE_MS = 5000;
export const MAX_PHOTOS = 20;

const savedPhotoSchema = z.object({
  id: z.number(),
  ownerId: z.string(),
  home: z.string(),
  room: z.string().nullable(),
  takenAt: z.number(),
  picture: z.instanceof(Blob),
});
export type SavedPhoto = z.infer<typeof savedPhotoSchema>;
export type PhotoSubject = Pick<SavedPhoto, "ownerId" | "home" | "room">;

export async function savePhoto(photo: Omit<SavedPhoto, "id">): Promise<boolean> {
  try {
    await withPhotos("readwrite", (photos) => {
      photos.add(photo);
      dropOldest(photos, photo.ownerId);
    });
    return true;
  } catch (error) {
    console.warn("The photo can't be kept in this browser.", error);
    return false;
  }
}

export async function listPhotos(ownerId: string): Promise<SavedPhoto[]> {
  const request = await withPhotos("readonly", (photos) => photos.index(BY_OWNER).getAll(ownerId));
  return z.array(savedPhotoSchema).parse(request.result).toReversed();
}

export async function deletePhoto(id: number): Promise<void> {
  await withPhotos("readwrite", (photos) => photos.delete(id));
}

function dropOldest(photos: IDBObjectStore, ownerId: string): void {
  const request = photos.index(BY_OWNER).getAllKeys(ownerId);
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
  const tooLate = AbortSignal.timeout(PATIENCE_MS);
  tooLate.addEventListener("abort", () => reject(new Error("The photos take too long to open.")));
  const request = indexedDB.open(DATABASE, VERSION);
  request.addEventListener("upgradeneeded", ({ oldVersion }) => makePhotos(request.result, oldVersion));
  request.addEventListener("success", () => {
    if (tooLate.aborted) {
      request.result.close();
    } else {
      resolve(request.result);
    }
  });
  request.addEventListener("error", () => reject(request.error ?? new Error("The photos can't be opened.")));
  return promise;
}

function makePhotos(database: IDBDatabase, oldVersion: number): void {
  if (oldVersion === WITHOUT_OWNERS) {
    database.deleteObjectStore(PHOTOS);
  }
  const photos = database.createObjectStore(PHOTOS, { keyPath: "id", autoIncrement: true });
  photos.createIndex(BY_OWNER, BY_OWNER);
}
