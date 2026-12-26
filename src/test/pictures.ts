import type { Selectable } from "kysely";

import { GET as thumbnailOf } from "../app/api/fables/[id]/thumbnail/route.ts";
import { GET as open } from "../app/api/pictures/[id]/route.ts";
import { POST as take } from "../app/api/pictures/route.ts";
import { uploadReplySchema } from "../lib/api-replies.ts";
import { currentDatabase } from "../server/current-database.ts";
import type { PicturesTable } from "../server/tables.ts";
import { withId } from "./fables.ts";
import { idOf } from "./people.ts";

type Headers = Record<string, string>;
type PictureRow = Pick<Selectable<PicturesTable>, "kind" | "key" | "is_stored" | "unused_since">;

const ADDRESS = "http://localhost/api/pictures";

export async function send(headers: Headers, picture: BodyInit, length: number | null): Promise<Response> {
  const announced = length === null ? {} : { "content-length": String(length) };
  return take(new Request(ADDRESS, { method: "POST", body: picture, headers: { ...headers, ...announced } }));
}

export async function upload(headers: Headers, picture: Uint8Array<ArrayBuffer>): Promise<string> {
  const response = await send(headers, picture, picture.byteLength);
  return uploadReplySchema.parse(await response.json()).id;
}

export async function openPicture(headers: Headers, id: string): Promise<Response> {
  return open(new Request(`${ADDRESS}/${id}`, { headers }), withId(id));
}

export async function openThumbnail(headers: Headers, fable: string): Promise<Response> {
  return thumbnailOf(new Request("http://localhost/api/fables", { headers }), withId(fable));
}

export async function picturesOf(email: string): Promise<PictureRow[]> {
  return currentDatabase()
    .selectFrom("pictures")
    .innerJoin("users", "users.id", "user_id")
    .select(["kind", "key", "is_stored", "unused_since"])
    .where("email", "=", email)
    .orderBy("created_at")
    .execute();
}

export async function deletedFiles(): Promise<string[]> {
  const files = await currentDatabase().selectFrom("deleted_files").select("key").execute();
  return files.map(({ key }) => key);
}

export async function keepPicture(email: string, size: number, isStored = true): Promise<string> {
  const id = crypto.randomUUID();
  const look = { type: "image/png", width: 400, height: 300 } as const;
  await currentDatabase()
    .insertInto("pictures")
    .values({
      id,
      user_id: await idOf(email),
      kind: "prepared",
      key: crypto.randomUUID(),
      size,
      is_stored: isStored,
      ...look,
    })
    .execute();
  return id;
}
