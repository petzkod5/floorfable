import { randomUUID } from "node:crypto";

import type { Insertable, NotNull, Selectable } from "kysely";

import type { BUSY } from "../lib/auth-messages.ts";
import { idSchema } from "../lib/id.ts";
import { currentDatabase, transact } from "./current-database.ts";
import { writeWhileSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";
import { findNoRoom } from "./storage-limit.ts";
import type { NoRoom } from "./storage-limit.ts";
import type { PicturesTable } from "./tables.ts";

export type FileRow = Pick<Selectable<PicturesTable>, "id" | "key">;
export type PreparedPicture = FileRow & Look;
type Look = { type: "image/png" | "image/jpeg"; width: number; height: number };
type StoredLook = Look & { size: number };
type Unwritten = "signed-out" | typeof BUSY;
type NewPicture = Omit<Insertable<PicturesTable>, "id" | "key" | "user_id" | "is_stored">;

export class PictureGoneError extends Error {
  override name = "PictureGoneError";
}

export async function reserveUpload(user: SignedInUser, size: number): Promise<FileRow | NoRoom | Unwritten> {
  return writeWhileSignedIn(
    user,
    async () => (await findNoRoom(user.id, size)) ?? addPicture(user.id, { kind: "upload", size }),
  );
}

export async function reservePrepared(
  user: SignedInUser,
  uploadId: string,
  look: StoredLook,
): Promise<FileRow | Unwritten> {
  return writeWhileSignedIn(user, async () => addPrepared(user.id, uploadId, look));
}

export async function addPrepared(userId: string, uploadId: string, look: StoredLook): Promise<FileRow> {
  return addPicture(userId, { kind: "prepared", ...look, made_from: uploadId });
}

export async function noteStored(id: string): Promise<void> {
  const { numUpdatedRows } = await currentDatabase()
    .updateTable("pictures")
    .set({ is_stored: true })
    .where("id", "=", id)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows !== 1n) {
    throw new PictureGoneError("A picture was deleted while its file arrived.");
  }
}

export async function replaceUpload(uploadId: string, preparedId: string): Promise<void> {
  await transact(async () => {
    await noteStored(preparedId);
    await deletePicture(uploadId);
  });
}

export async function deletePicture(id: string): Promise<void> {
  await currentDatabase().deleteFrom("pictures").where("id", "=", id).execute();
}

export async function deleteUploads(userId: string, ids: string[]): Promise<void> {
  await currentDatabase()
    .deleteFrom("pictures")
    .where("id", "in", ids)
    .where("user_id", "=", userId)
    .where("kind", "=", "upload")
    .execute();
}

export async function deleteUnusedUploads(userId: string, ids: string[]): Promise<void> {
  if (ids.length === 0) {
    return;
  }
  await currentDatabase()
    .deleteFrom("pictures")
    .where("id", "in", ids)
    .where("user_id", "=", userId)
    .where("kind", "=", "upload")
    .where((eb) =>
      eb.not(eb.exists(eb.selectFrom("reading_tasks").select("position").whereRef("upload_id", "=", "pictures.id"))),
    )
    .where((eb) =>
      eb.not(eb.exists(eb.selectFrom("task_pages").select("page").whereRef("upload_id", "=", "pictures.id"))),
    )
    .execute();
}

export async function findUpload(userId: string, id: string): Promise<FileRow | null> {
  const upload = await currentDatabase()
    .selectFrom("pictures")
    .select(["id", "key"])
    .where("id", "=", id)
    .where("user_id", "=", userId)
    .where("kind", "=", "upload")
    .where("is_stored", "=", true)
    .executeTakeFirst();
  return upload ?? null;
}

export async function findPrepared(userId: string, id: string): Promise<PreparedPicture | null> {
  if (!idSchema.safeParse(id).success) {
    return null;
  }
  const picture = await currentDatabase()
    .selectFrom("pictures")
    .select(["id", "key", "type", "width", "height"])
    .where("user_id", "=", userId)
    .where("kind", "=", "prepared")
    .where("is_stored", "=", true)
    .where((eb) => eb.or([eb("id", "=", id), eb("made_from", "=", id)]))
    .$narrowType<{ type: NotNull; width: NotNull; height: NotNull }>()
    .executeTakeFirst();
  return picture ?? null;
}

export async function markUsed(userId: string, ids: string[]): Promise<void> {
  const wanted = new Set(ids);
  if (wanted.size === 0) {
    return;
  }
  const { numUpdatedRows } = await currentDatabase()
    .updateTable("pictures")
    .set({ unused_since: null })
    .where("id", "in", [...wanted])
    .where("user_id", "=", userId)
    .where("kind", "=", "prepared")
    .where("is_stored", "=", true)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows !== BigInt(wanted.size)) {
    throw new PictureGoneError("A floor names a picture that isn't there.");
  }
}

async function addPicture(userId: string, picture: NewPicture): Promise<FileRow> {
  const row = { id: randomUUID(), key: randomUUID() };
  await currentDatabase()
    .insertInto("pictures")
    .values({ ...picture, ...row, user_id: userId })
    .execute();
  return row;
}
