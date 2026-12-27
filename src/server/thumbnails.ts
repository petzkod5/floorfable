import { addressOf, builtInPictureSchema } from "../lib/picture.ts";
import { currentDatabase } from "./current-database.ts";
import { isAt } from "./fables.ts";

type Thumbnail = { address: string } | { drawn: Uint8Array<ArrayBuffer> };

export const THUMBNAIL_TYPE = "image/webp";

export async function findThumbnail(userId: string, id: string): Promise<Thumbnail | null> {
  const found = await currentDatabase()
    .selectFrom("fables")
    .innerJoin("fable_floors", "fable_id", "fables.id")
    .leftJoin("pictures", "pictures.id", "picture_id")
    .select(["built_in_picture", "thumbnail"])
    .where(isAt({ userId, id }))
    .where("position", "=", 0)
    .executeTakeFirst();
  const { built_in_picture: builtIn = null, thumbnail = null } = found ?? {};
  if (builtIn !== null) {
    return { address: addressOf(builtInPictureSchema.parse({ builtIn })) };
  }
  return thumbnail && { drawn: new Uint8Array(thumbnail) };
}
