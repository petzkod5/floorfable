import { z } from "zod";

import { fableSchema, MAX_FABLES } from "../lib/fable.ts";
import type { Fable, FableSummary } from "../lib/fable.ts";
import { db, writeAlone } from "./db.ts";

type Picture = { data: Uint8Array<ArrayBuffer>; type: string };

const summaryRowsSchema = z.array(z.object({ id: z.string(), title: z.string(), updated_at: z.number() }));
const fableRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  plan: z.string(),
  arrangement: z.string().nullable(),
  house: z.string().nullable(),
  settings: z.string(),
  width: z.number(),
  height: z.number(),
  updated_at: z.number(),
  revision: z.number(),
});
const pictureRowSchema = z.object({ picture: z.instanceof(Uint8Array), picture_type: z.string() });
const countRowSchema = z.object({ count: z.number() });

export async function listFables(userId: string): Promise<FableSummary[]> {
  const database = await db();
  const rows = database
    .prepare("SELECT id, title, updated_at FROM fables WHERE user_id = ? ORDER BY updated_at DESC, rowid DESC")
    .all(userId);
  return summaryRowsSchema.parse(rows).map(({ id, title, updated_at: updatedAt }) => ({ id, title, updatedAt }));
}

export async function getFable(userId: string, id: string): Promise<Fable | null> {
  const database = await db();
  const row = database
    .prepare(
      `SELECT id, title, plan, arrangement, house, settings, width, height, updated_at, revision
       FROM fables WHERE id = ? AND user_id = ?`,
    )
    .get(id, userId);
  if (!row) {
    return null;
  }
  const { plan, arrangement, house, settings, updated_at: updatedAt, ...rest } = fableRowSchema.parse(row);
  const parsed: Record<"plan" | "arrangement" | "house" | "settings", unknown> = {
    plan: JSON.parse(plan),
    arrangement: arrangement === null ? null : JSON.parse(arrangement),
    house: house === null ? null : JSON.parse(house),
    settings: JSON.parse(settings),
  };
  return fableSchema.parse({ ...rest, updatedAt, ...parsed });
}

export async function getPicture(userId: string, id: string, floor = 0): Promise<Picture | null> {
  const database = await db();
  const row =
    floor === 0
      ? database.prepare("SELECT picture, picture_type FROM fables WHERE id = ? AND user_id = ?").get(id, userId)
      : database
          .prepare(
            `SELECT other.picture, other.picture_type FROM fable_floor_pictures AS other
             JOIN fables ON fables.id = other.fable_id
             WHERE fables.id = ? AND fables.user_id = ? AND other.floor = ?`,
          )
          .get(id, userId, floor);
  if (!row) {
    return null;
  }
  const { picture, picture_type: type } = pictureRowSchema.parse(row);
  return { data: new Uint8Array(picture), type };
}

export async function deleteFable(userId: string, id: string): Promise<boolean> {
  return writeAlone(
    (database) => database.prepare("DELETE FROM fables WHERE id = ? AND user_id = ?").run(id, userId).changes === 1,
  );
}

export async function hasRoomToRead(userId: string, fableId: string | null): Promise<boolean> {
  const database = await db();
  const known = database.prepare("SELECT id FROM fables WHERE id = ? AND user_id = ?").get(fableId, userId);
  const row = database.prepare("SELECT COUNT(*) AS count FROM fables WHERE user_id = ?").get(userId);
  return known !== undefined || countRowSchema.parse(row).count < MAX_FABLES;
}
