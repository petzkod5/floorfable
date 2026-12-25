import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import type { Refusal } from "../lib/api-replies.ts";
import type { Arrangement } from "../lib/arrangement.ts";
import { MAX_FABLES } from "../lib/fable.ts";
import type { ChangedFable, FableHouse, FableSettings, NewFableStamp, ReplacedFableStamp } from "../lib/fable.ts";
import type { RawPlan } from "../lib/plan/schema.ts";
import { changeFloors } from "./change-floors.ts";
import { writeWhileSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";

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
export type SaveResult = { id: string; revision: number } | Refusal | "misfit" | "signed-out";
type Address = { userId: string; id: string };
type OwnFable = { owner: SignedInUser; id: string };

const stampRowSchema = z.object({ revision: z.number(), last_save: z.string().nullable() });
const floorsRowSchema = z.object({ title: z.string(), house: z.string().nullable() });

export async function createFable(owner: SignedInUser, stamp: NewFableStamp, fable: NewFable): Promise<SaveResult> {
  const { id: userId } = owner;
  const { id, saveId } = stamp;
  const now = Date.now();
  return writeWhileSignedIn(owner, (database) =>
    allOrNothing(database, () => {
      const { changes } = database
        .prepare(
          `INSERT INTO fables (id, user_id, title, plan, settings, picture, picture_type, width, height, created_at, updated_at, revision)
           SELECT ?, ?, '', '', '', '', '', 0, 0, ?, ?, 0
           WHERE (SELECT COUNT(*) FROM fables WHERE user_id = ?) < ?
           ON CONFLICT (id) DO NOTHING`,
        )
        .run(id, userId, now, now, userId, MAX_FABLES);
      if (changes === 0) {
        const known = findSave(database, { userId, id }, saveId);
        return known === "gone" ? "full" : known;
      }
      return writeFable(database, { userId, id }, { revision: 0, saveId, fable });
    }),
  );
}

export async function replaceFable(
  { owner, id }: OwnFable,
  { revision, saveId }: ReplacedFableStamp,
  fable: NewFable,
): Promise<SaveResult> {
  return writeWhileSignedIn(owner, (database) =>
    allOrNothing(database, () => writeFable(database, { userId: owner.id, id }, { revision, saveId, fable })),
  );
}

export async function changeFable({ owner, id }: OwnFable, changed: ChangedFable): Promise<SaveResult> {
  return writeWhileSignedIn(owner, (database) => writeChanges(database, { userId: owner.id, id }, changed));
}

function writeChanges(database: DatabaseSync, { userId, id }: Address, changed: ChangedFable): SaveResult {
  const { revision, saveId, changes } = changed;
  const stored = database
    .prepare("SELECT title, house FROM fables WHERE id = ? AND user_id = ? AND revision = ?")
    .get(id, userId, revision);
  if (!stored) {
    return findSave(database, { userId, id }, saveId);
  }
  const { title, house } = floorsRowSchema.parse(stored);
  const floors = changeFloors({ title, house }, changes);
  if (!floors) {
    return "misfit";
  }
  const result = database
    .prepare(
      `UPDATE fables
       SET title = COALESCE(?, title), plan = COALESCE(?, plan), settings = COALESCE(?, settings),
           arrangement = IIF(?, arrangement, ?), house = COALESCE(?, house),
           updated_at = ?, revision = revision + 1, last_save = ?
       WHERE id = ? AND user_id = ? AND revision = ?`,
    )
    .run(
      changes.title ?? null,
      toJson(floors.plan),
      toJson(changes.settings),
      floors.arrangement === undefined ? 1 : 0,
      toJson(floors.arrangement),
      toJson(floors.house),
      Date.now(),
      saveId,
      id,
      userId,
      revision,
    );
  return result.changes === 1 ? { id, revision: revision + 1 } : findSave(database, { userId, id }, saveId);
}

type WholeFable = ReplacedFableStamp & { fable: NewFable };

function writeFable(
  database: DatabaseSync,
  { userId, id }: Address,
  { revision, saveId, fable }: WholeFable,
): SaveResult {
  const result = database
    .prepare(
      `UPDATE fables SET title = ?, plan = ?, arrangement = ?, house = ?, settings = ?,
         picture = ?, picture_type = ?, width = ?, height = ?,
         updated_at = ?, revision = revision + 1, last_save = ?
       WHERE id = ? AND user_id = ? AND revision = ?`,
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
      saveId,
      id,
      userId,
      revision,
    );
  if (result.changes === 0) {
    return findSave(database, { userId, id }, saveId);
  }
  database.prepare("DELETE FROM fable_floor_pictures WHERE fable_id = ?").run(id);
  const insert = database.prepare(
    "INSERT INTO fable_floor_pictures (fable_id, floor, picture, picture_type) VALUES (?, ?, ?, ?)",
  );
  for (const [index, { picture, pictureType }] of fable.floorPictures.entries()) {
    insert.run(id, index + 1, picture, pictureType);
  }
  return { id, revision: revision + 1 };
}

function findSave(database: DatabaseSync, { userId, id }: Address, saveId: string): SaveResult {
  const row = database.prepare("SELECT revision, last_save FROM fables WHERE id = ? AND user_id = ?").get(id, userId);
  if (!row) {
    return "gone";
  }
  const { revision, last_save: lastSave } = stampRowSchema.parse(row);
  return lastSave === saveId ? { id, revision } : "outdated";
}

function allOrNothing<Result>(database: DatabaseSync, write: () => Result): Result {
  database.exec("SAVEPOINT fable");
  try {
    const result = write();
    database.exec("RELEASE fable");
    return result;
  } catch (error) {
    database.exec("ROLLBACK TO fable; RELEASE fable");
    throw error;
  }
}

function toJson(value: RawPlan | Arrangement | FableHouse | FableSettings | null | undefined): string | null {
  return value ? JSON.stringify(value) : null;
}
