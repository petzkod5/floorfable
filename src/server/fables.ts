import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import type { Arrangement } from "../lib/arrangement.ts";
import { fableSchema, MAX_FABLES } from "../lib/fable.ts";
import type { Fable, FableChanges, FableHouse, FableSettings, FableSummary } from "../lib/fable.ts";
import type { RawPlan } from "../lib/plan/schema.ts";
import { db } from "./db.ts";

export const MAX_PLAN_LENGTH = 2_000_000;
export const MAX_ARRANGEMENT_LENGTH = 1_000_000;

export type StoredPicture = { picture: Uint8Array; pictureType: string };
export type NewFable = StoredPicture & {
  title: string;
  plan: RawPlan;
  arrangement: Arrangement | null;
  settings: FableSettings;
  width: number;
  height: number;
  house: FableHouse | null;
  floorPictures: StoredPicture[];
};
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
      `SELECT id, title, plan, arrangement, house, settings, width, height, updated_at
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

export async function createFable(userId: string, fable: NewFable): Promise<string | null> {
  const database = await db();
  if (countFables(database, userId) >= MAX_FABLES) {
    return null;
  }
  const id = randomUUID();
  const now = Date.now();
  allOrNothing(database, () => {
    database
      .prepare(
        `INSERT INTO fables (id, user_id, title, plan, settings, picture, picture_type, width, height, created_at, updated_at)
         VALUES (?, ?, '', '', '', '', '', 0, 0, ?, ?)`,
      )
      .run(id, userId, now, now);
    writeFable(database, id, fable);
  });
  return id;
}

export async function replaceFable(userId: string, id: string, fable: NewFable): Promise<boolean> {
  const database = await db();
  if (!database.prepare("SELECT id FROM fables WHERE id = ? AND user_id = ?").get(id, userId)) {
    return false;
  }
  allOrNothing(database, () => writeFable(database, id, fable));
  return true;
}

export async function updateFable(
  userId: string,
  id: string,
  { title, plan, arrangement, settings }: FableChanges,
): Promise<Fable | null> {
  const database = await db();
  database
    .prepare(
      `UPDATE fables
       SET title = COALESCE(?, title), plan = COALESCE(?, plan), settings = COALESCE(?, settings),
           arrangement = IIF(?, arrangement, ?), updated_at = ?
       WHERE id = ? AND user_id = ?`,
    )
    .run(
      title ?? null,
      toJson(plan),
      toJson(settings),
      arrangement === undefined ? 1 : 0,
      toJson(arrangement),
      Date.now(),
      id,
      userId,
    );
  return getFable(userId, id);
}

export async function deleteFable(userId: string, id: string): Promise<boolean> {
  const database = await db();
  return database.prepare("DELETE FROM fables WHERE id = ? AND user_id = ?").run(id, userId).changes === 1;
}

function writeFable(database: DatabaseSync, id: string, fable: NewFable): void {
  database
    .prepare(
      `UPDATE fables SET title = ?, plan = ?, arrangement = ?, house = ?, settings = ?,
         picture = ?, picture_type = ?, width = ?, height = ?, updated_at = ? WHERE id = ?`,
    )
    .run(
      fable.title,
      JSON.stringify(fable.plan),
      toJson(fable.arrangement),
      toJson(fable.house),
      JSON.stringify(fable.settings),
      fable.picture,
      fable.pictureType,
      fable.width,
      fable.height,
      Date.now(),
      id,
    );
  database.prepare("DELETE FROM fable_floor_pictures WHERE fable_id = ?").run(id);
  const insert = database.prepare(
    "INSERT INTO fable_floor_pictures (fable_id, floor, picture, picture_type) VALUES (?, ?, ?, ?)",
  );
  for (const [index, { picture, pictureType }] of fable.floorPictures.entries()) {
    insert.run(id, index + 1, picture, pictureType);
  }
}

function allOrNothing(database: DatabaseSync, write: () => void): void {
  database.exec("SAVEPOINT fable");
  try {
    write();
    database.exec("RELEASE fable");
  } catch (error) {
    database.exec("ROLLBACK TO fable; RELEASE fable");
    throw error;
  }
}

function countFables(database: DatabaseSync, userId: string): number {
  const row = database.prepare("SELECT COUNT(*) AS count FROM fables WHERE user_id = ?").get(userId);
  return countRowSchema.parse(row).count;
}

function toJson(value: RawPlan | Arrangement | FableHouse | FableSettings | null | undefined): string | null {
  return value ? JSON.stringify(value) : null;
}
