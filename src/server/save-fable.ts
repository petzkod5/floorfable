import type { Insertable, Updateable } from "kysely";

import type { Refusal } from "../lib/api-replies.ts";
import type { Arrangement } from "../lib/arrangement.ts";
import type { BUSY } from "../lib/auth-messages.ts";
import { MAX_FABLES } from "../lib/fable.ts";
import type { ChangedFable, FloorChanges, NewFable, ReplacedFable, WholeFable } from "../lib/fable.ts";
import type { RoofPlan } from "../lib/house/roof-plan.ts";
import { isDrawnHere } from "../lib/picture.ts";
import type { Picture } from "../lib/picture.ts";
import { lineUpPlaced } from "./catalog/line-up-models.ts";
import type { Furniture } from "./catalog/line-up-models.ts";
import { matchFloors } from "./change-floors.ts";
import { currentDatabase } from "./current-database.ts";
import { copyTaste } from "./designs/taste-profiles.ts";
import { countFables, isAt } from "./fables.ts";
import type { Address } from "./fables.ts";
import { writeWhileSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";
import { markUsed, PictureGoneError } from "./pictures.ts";
import { takeFloors } from "./readings/take-floors.ts";
import type { Tables } from "./tables.ts";
import { describeEdit, describeNew } from "./usage/describe-save.ts";
import type { Edit } from "./usage/describe-save.ts";
import { recordUse } from "./usage/record-use.ts";
import type { UsageEvent } from "./usage/record-use.ts";

export type SaveResult =
  | { id: string; revision: number }
  | Refusal
  | "misfit"
  | "no-picture"
  | "signed-out"
  | typeof BUSY;
type Written = SaveResult | { saved: SaveResult; event: UsageEvent };
type OwnFable = { owner: SignedInUser; id: string };
type Stamp = { revision: number; saveId: string };
type Head = Pick<Insertable<Tables["fables"]>, "title" | "settings" | "roof">;

export async function createFable(
  owner: SignedInUser,
  { id, saveId, taken, copyOf, ...fable }: NewFable,
): Promise<SaveResult> {
  const { id: userId } = owner;
  return saveWhole(owner, arrangementsIn(fable), async () => {
    const hasRoom = (await countFables(userId)) < MAX_FABLES;
    const isMade = hasRoom && (await addFable({ userId, id }, saveId, fable));
    if (!isMade) {
      const known = await findSave({ userId, id }, saveId);
      return known === "gone" ? "full" : known;
    }
    const readings = await takeFloors(userId, taken);
    await addFloors({ userId, id }, fable);
    const isCopy = copyOf !== null;
    if (isCopy) {
      await copyTaste({ userId, id: copyOf }, id);
    }
    return { saved: { id, revision: 1 }, event: { userId, fableId: id, what: describeNew(fable, readings, isCopy) } };
  });
}

export async function replaceFable(
  { owner, id }: OwnFable,
  { revision, saveId, taken, ...fable }: ReplacedFable,
): Promise<SaveResult> {
  const address = { userId: owner.id, id };
  return saveWhole(owner, arrangementsIn(fable), async () => {
    const before = await holdFable(address, revision);
    const saved = await updateFable(address, { revision, saveId }, headOf(fable));
    if (typeof saved === "object") {
      await takeFloors(owner.id, taken);
      await currentDatabase().deleteFrom("fable_floors").where("fable_id", "=", id).execute();
      await addFloors(address, fable);
    }
    const { title, settings, house } = fable;
    const changes = { title, settings, roof: house?.roof ?? null };
    return before ? { saved, event: edited(address, { before, changes, hasOtherFloors: true }) } : saved;
  });
}

export async function changeFable({ owner, id }: OwnFable, changed: ChangedFable): Promise<SaveResult> {
  const furniture = changed.changes.floors?.map(({ arrangement }) => arrangement) ?? [];
  return saveWhole(owner, furniture, async () => writeChanges({ userId: owner.id, id }, changed));
}

async function saveWhole(
  owner: SignedInUser,
  furniture: Furniture[],
  save: () => Promise<Written>,
): Promise<SaveResult> {
  try {
    const written = await writeWhileSignedIn(owner, save);
    if (typeof written === "string" || !("event" in written)) {
      return written;
    }
    recordUse(written.event);
    lineUpPlaced(furniture);
    return written.saved;
  } catch (error) {
    if (error instanceof PictureGoneError) {
      return "no-picture";
    }
    throw error;
  }
}

async function writeChanges(address: Address, { changes, taken, ...stamp }: ChangedFable): Promise<Written> {
  const { title, settings, roof, floors = [] } = changes;
  const database = currentDatabase();
  const before = await holdFable(address, stamp.revision);
  if (!before) {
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
  await takeFloors(address.userId, taken);
  if (roof !== undefined) {
    await makeHouse(address.id, before.title);
  }
  const saved = await updateFable(address, stamp, {
    ...(title !== undefined && { title }),
    ...(settings && { settings: JSON.stringify(settings) }),
    ...(roof !== undefined && { roof: toJson(roof) }),
  });
  return { saved, event: edited(address, { before, changes, hasOtherFloors: false }) };
}

function edited({ userId, id }: Address, edit: Edit): UsageEvent {
  return { userId, fableId: id, what: async () => describeEdit(id, edit) };
}

async function holdFable(address: Address, revision: number): Promise<Edit["before"] | undefined> {
  return currentDatabase()
    .selectFrom("fables")
    .select(["title", "settings", "roof"])
    .where(isAt(address))
    .where("revision", "=", revision)
    .forNoKeyUpdate()
    .executeTakeFirst();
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

async function addFable({ userId, id }: Address, saveId: string, fable: WholeFable): Promise<boolean> {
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
  { revision, saveId }: Stamp,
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

async function addFloors({ userId, id }: Address, { house, ...main }: WholeFable): Promise<void> {
  const { name = null, storey = 0, otherFloors = [] } = house ?? {};
  const floors = [{ ...main, name, storey }, ...otherFloors];
  await markUsed(
    userId,
    floors.flatMap(({ picture }) => ("id" in picture ? [picture.id] : [])),
  );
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
        ...namePicture(floor.picture),
      })),
    )
    .execute();
}

function namePicture(
  picture: Picture,
): Pick<Insertable<Tables["fable_floors"]>, "picture_id" | "built_in_picture" | "drawn_id"> {
  if (isDrawnHere(picture)) {
    return { drawn_id: picture.drawn };
  }
  return "id" in picture ? { picture_id: picture.id } : { built_in_picture: picture.builtIn };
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

function headOf({ title, settings, house }: WholeFable): Head {
  return { title, settings: JSON.stringify(settings), roof: toJson(house?.roof ?? null) };
}

function arrangementsIn({ arrangement, house }: WholeFable): Furniture[] {
  return [arrangement, ...(house?.otherFloors ?? []).map((floor) => floor.arrangement)];
}

function toJson(value: Arrangement | RoofPlan | null): string | null {
  return value && JSON.stringify(value);
}
