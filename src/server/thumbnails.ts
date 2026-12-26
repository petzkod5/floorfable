import type { Picture } from "../lib/picture.ts";
import { pictureSchema } from "../lib/picture.ts";
import { currentDatabase } from "./current-database.ts";
import { isAt } from "./fables.ts";
import { openPicture } from "./open-picture.ts";
import { waitForTurn } from "./picture-line.ts";
import { findPrepared, PictureGoneError } from "./pictures.ts";
import { readFile, StorageError } from "./storage.ts";

type Thumbnail = Uint8Array<ArrayBuffer>;
type KeptPicture = { userId: string; id: string };

export const THUMBNAIL_TYPE = "image/webp";
const LONGEST_EDGE = 192;
const MAX_MEGAPIXELS = 50;
const MOST_KEPT = 1000;
const AT_ONCE = 2;

const kept = new Map<string, Thumbnail>();

export async function findPictureOfFable(userId: string, id: string): Promise<Picture | null> {
  const found = await currentDatabase()
    .selectFrom("fables")
    .innerJoin("fable_floors", "fable_id", "id")
    .select(["picture_id", "built_in_picture"])
    .where(isAt({ userId, id }))
    .where("position", "=", 0)
    .executeTakeFirst();
  return found
    ? pictureSchema.parse(found.picture_id === null ? { builtIn: found.built_in_picture } : { id: found.picture_id })
    : null;
}

export async function shrinkToThumbnail(picture: KeptPicture, signal: AbortSignal): Promise<Thumbnail> {
  const { id } = picture;
  const line = { line: "thumbnails", places: AT_ONCE, signal, endsLine: isStorageAway };
  const thumbnail = kept.get(id) ?? (await waitForTurn(line, async () => draw(picture, signal)));
  keep(id, thumbnail);
  return thumbnail;
}

async function draw({ userId, id }: KeptPicture, signal: AbortSignal): Promise<Thumbnail> {
  const file = await findPrepared(userId, id);
  if (!file) {
    throw new PictureGoneError("A floor names a picture that isn't there.");
  }
  const { source } = await openPicture(await readFile(file.key, signal), MAX_MEGAPIXELS);
  const drawn = await source
    .resize({ width: LONGEST_EDGE, height: LONGEST_EDGE, fit: "inside", withoutEnlargement: true })
    .webp()
    .toBuffer();
  return new Uint8Array(drawn);
}

function isStorageAway(error: unknown): boolean {
  return error instanceof StorageError;
}

function keep(id: string, thumbnail: Thumbnail): void {
  kept.delete(id);
  kept.set(id, thumbnail);
  const [oldest] = kept.keys();
  if (kept.size > MOST_KEPT && oldest !== undefined) {
    kept.delete(oldest);
  }
}
