import type { Insertable, Updateable } from "kysely";

import type { Refusal } from "../lib/api-replies.ts";
import type { Arrangement } from "../lib/arrangement.ts";
import type { BUSY } from "../lib/auth-messages.ts";
import { MAX_FABLES } from "../lib/fable.ts";
import type {
  ChangedFable,
  FableHouse,
  FableSettings,
  FloorChanges,
  NewFableStamp,
  ReplacedFableStamp,
} from "../lib/fable.ts";
import type { RoofPlan } from "../lib/house/roof-plan.ts";
import { itemAt } from "../lib/item-at.ts";
import type { RawPlan } from "../lib/plan/schema.ts";
import { matchFloors } from "./change-floors.ts";
import { currentDatabase } from "./current-database.ts";
import { countFables, isAt } from "./fables.ts";
import type { Address } from "./fables.ts";
import { writeWhileSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";
import type { Tables } from "./tables.ts";

export type StoredPicture = { picture: Uint8Array; pictureType: string };
export type NewFable = {
  title: string;
  plan: RawPlan;
  arrangement: Arrangement | null;
  settings: FableSettings;
  width: number;
  height: number;
  house: FableHouse | null;
  pictures: StoredPicture[];
};
export type SaveResult = { id: string; revision: number } | Refusal | "misfit" | "signed-out" | typeof BUSY;
type OwnFable = { owner: SignedInUser; id: string };
type Head = Pick<Insertable<Tables["fables"]>, "title" | "settings" | "roof">;

export async function createFable(owner: SignedInUser, stamp: NewFableStamp, fable: NewFable): Promise<SaveResult> {
  const { id, saveId } = stamp;
  const { id: userId } = owner;
  return writeWhileSignedIn(owner, async () => {
    const hasRoom = (await countFables(userId)) < MAX_FABLES;
    const isMade = hasRoom && (await addFable({ userId, id }, saveId, fable));
    if (!isMade) {
      const known = await findSave({ userId, id }, saveId);
      return known === "gone" ? "full" : known;
    }
    await addFloors(id, fable);
    return { id, revision: 1 };
  });
}

export async function replaceFable(
  { owner, id }: OwnFable,
  { revision, saveId }: ReplacedFableStamp,
  fable: NewFable,
): Promise<SaveResult> {
  const address = { userId: owner.id, id };
  return writeWhileSignedIn(owner, async () => {
    const saved = await updateFable(address, { revision, saveId }, headOf(fable));
    if (typeof saved === "object") {
      await currentDatabase().deleteFrom("fable_floors").where("fable_id", "=", id).execute();
      await addFloors(id, fable);
    }
    return saved;
  });
}

export async function changeFable({ owner, id }: OwnFable, changed: ChangedFable): Promise<SaveResult> {
  return writeWhileSignedIn(owner, async () => writeChanges({ userId: owner.id, id }, changed));
}

async function writeChanges(address: Address, { changes, ...stamp }: ChangedFable): Promise<SaveResult> {
  const { title, settings, roof, floors = [] } = changes;
  const database = currentDatabase();
  const stored = await database
    .selectFrom("fables")
    .select("title")
    .where(isAt(address))
    .where("revision", "=", stamp.revision)
    .forUpdate()
    .executeTakeFirst();
  if (!stored) {
    return findSave(address, stamp.saveId);
  }
  const storeys = await database
    .selectFrom("fable_floors")
    .select(["position", "storey"])
    .where("fable_id", "=", address.id)
    .orderBy("position")
    .execute();
  const changed = matchFloors(storeys, floors);
  if (!changed) {
    return "misfit";
  }
  await Promise.all(changed.map(async ({ position, change }) => changeFloor(address.id, position, change)));
  if (roof !== undefined) {
    await makeHouse(address.id, stored.title);
  }
  return updateFable(address, stamp, {
    ...(title !== undefined && { title }),
    ...(settings && { settings: JSON.stringify(settings) }),
    ...(roof !== undefined && { roof: toJson(roof) }),
  });
}

async function changeFloor(id: string, position: number, { plan, arrangement }: FloorChanges): Promise<void> {
  if (plan === undefined && arrangement === undefined) {
    return;
  }
  await currentDatabase()
    .updateTable("fable_floors")
    .set({
      ...(plan && { plan: JSON.stringify(plan) }),
      ...(arrangement !== undefined && { arrangement: toJson(arrangement) }),
    })
    .where("fable_id", "=", id)
    .where("position", "=", position)
    .execute();
}

async function makeHouse(id: string, name: string): Promise<void> {
  await currentDatabase()
    .updateTable("fable_floors")
    .set({ name })
    .where("fable_id", "=", id)
    .where("position", "=", 0)
    .where("name", "is", null)
    .execute();
}

async function addFable({ userId, id }: Address, saveId: string, fable: NewFable): Promise<boolean> {
  const now = new Date();
  const { numInsertedOrUpdatedRows } = await currentDatabase()
    .insertInto("fables")
    .values({
      id,
      user_id: userId,
      ...headOf(fable),
      revision: 1,
      last_save: saveId,
      created_at: now,
      updated_at: now,
    })
    .onConflict((conflict) => conflict.column("id").doNothing())
    .executeTakeFirstOrThrow();
  return numInsertedOrUpdatedRows === 1n;
}

async function updateFable(
  address: Address,
  { revision, saveId }: ReplacedFableStamp,
  head: Updateable<Tables["fables"]>,
): Promise<SaveResult> {
  const { numUpdatedRows } = await currentDatabase()
    .updateTable("fables")
    .set({ ...head, revision: revision + 1, last_save: saveId, updated_at: new Date() })
    .where(isAt(address))
    .where("revision", "=", revision)
    .executeTakeFirstOrThrow();
  return numUpdatedRows === 1n ? { id: address.id, revision: revision + 1 } : findSave(address, saveId);
}

async function addFloors(id: string, { house, pictures, ...main }: NewFable): Promise<void> {
  const { name = null, storey = 0, otherFloors = [] } = house ?? {};
  const floors = [{ ...main, name, storey }, ...otherFloors];
  await currentDatabase()
    .insertInto("fable_floors")
    .values(
      floors.map((floor, position) => ({
        fable_id: id,
        position,
        name: floor.name,
        storey: floor.storey,
        plan: JSON.stringify(floor.plan),
        arrangement: toJson(floor.arrangement),
        width: floor.width,
        height: floor.height,
        picture: itemAt(pictures, position).picture,
        picture_type: itemAt(pictures, position).pictureType,
      })),
    )
    .execute();
}

async function findSave(address: Address, saveId: string): Promise<SaveResult> {
  const saved = await currentDatabase()
    .selectFrom("fables")
    .select(["revision", "last_save"])
    .where(isAt(address))
    .executeTakeFirst();
  if (!saved) {
    return "gone";
  }
  return saved.last_save === saveId ? { id: address.id, revision: saved.revision } : "outdated";
}

function headOf({ title, settings, house }: NewFable): Head {
  return { title, settings: JSON.stringify(settings), roof: toJson(house?.roof ?? null) };
}

function toJson(value: Arrangement | RoofPlan | null): string | null {
  return value && JSON.stringify(value);
}
