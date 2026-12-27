import type { Expression, ExpressionBuilder, Selectable, SqlBool } from "kysely";

import type { BUSY } from "../lib/auth-messages.ts";
import { fableSchema, MAX_FABLES } from "../lib/fable.ts";
import type { Fable, FableSummary } from "../lib/fable.ts";
import { idSchema } from "../lib/id.ts";
import { currentDatabase } from "./current-database.ts";
import type { SignedInUser } from "./people.ts";
import { endReadingsFor } from "./readings/cancel-reading.ts";
import { changeOwnReadings } from "./readings/change-readings.ts";
import type { Tables } from "./tables.ts";

export type Address = { userId: string; id: string };
type FloorRow = Pick<Selectable<Tables["fable_floors"]>, (typeof FLOOR_COLUMNS)[number]>;

const FLOOR_COLUMNS = [
  "name",
  "storey",
  "plan",
  "arrangement",
  "width",
  "height",
  "picture_id",
  "built_in_picture",
] as const;

export function isAt({ userId, id }: Address) {
  const { data: known = null } = idSchema.safeParse(id);
  return (eb: ExpressionBuilder<Tables, "fables">): Expression<SqlBool> =>
    eb.and([eb("fables.id", "=", known), eb("fables.user_id", "=", userId)]);
}

export async function listFables(userId: string): Promise<FableSummary[]> {
  const fables = await currentDatabase()
    .selectFrom("fables")
    .select(["id", "title", "updated_at"])
    .where("user_id", "=", userId)
    .orderBy("updated_at", "desc")
    .orderBy("created_at", "desc")
    .execute();
  return fables.map(({ id, title, updated_at: updatedAt }) => ({ id, title, updatedAt: updatedAt.getTime() }));
}

export async function getFable(userId: string, id: string): Promise<Fable | null> {
  const [main, ...others] = await currentDatabase()
    .selectFrom("fables")
    .innerJoin("fable_floors", "fable_id", "id")
    .select(["id", "title", "settings", "roof", "revision", "updated_at"])
    .select(FLOOR_COLUMNS)
    .where(isAt({ userId, id }))
    .orderBy("position")
    .execute();
  if (!main) {
    return null;
  }
  const { title, settings, roof, revision, updated_at: updatedAt } = main;
  const { name, storey, ...drawing } = floorOf(main);
  const house = name === null ? null : { name, storey, roof, otherFloors: others.map((floor) => floorOf(floor)) };
  return fableSchema.parse({
    id: main.id,
    title,
    settings,
    revision,
    updatedAt: updatedAt.getTime(),
    ...drawing,
    house,
  });
}

export async function listFloors(id: string): Promise<ReturnType<typeof floorOf>[]> {
  const floors = await currentDatabase()
    .selectFrom("fable_floors")
    .select(FLOOR_COLUMNS)
    .where("fable_id", "=", id)
    .orderBy("position")
    .execute();
  return floors.map((floor) => floorOf(floor));
}

function floorOf({
  name,
  storey,
  plan,
  arrangement,
  width,
  height,
  ...floor
}: FloorRow): Omit<FloorRow, "picture_id" | "built_in_picture"> & { picture: object } {
  const picture = floor.picture_id === null ? { builtIn: floor.built_in_picture } : { id: floor.picture_id };
  return { name, storey, plan, arrangement, width, height, picture };
}

export async function deleteFable(user: SignedInUser, id: string): Promise<boolean | "signed-out" | typeof BUSY> {
  const fable = { userId: user.id, id };
  return changeOwnReadings(user, async (log) => {
    const { numDeletedRows } = await currentDatabase()
      .deleteFrom("fables")
      .where(isAt(fable))
      .executeTakeFirstOrThrow();
    const isDeleted = numDeletedRows === 1n;
    if (isDeleted) {
      await endReadingsFor(fable, log);
      log.events.push({ name: "fable-deleted", at: new Date(), userId: user.id, fableId: null, details: {} });
    }
    return isDeleted;
  });
}

export async function hasRoomToRead(userId: string, fableId: string | null): Promise<boolean> {
  const known = await currentDatabase()
    .selectFrom("fables")
    .select("id")
    .where(isAt({ userId, id: fableId ?? "" }))
    .executeTakeFirst();
  return known !== undefined || (await countFables(userId)) < MAX_FABLES;
}

export async function countFables(userId: string): Promise<number> {
  const { count } = await currentDatabase()
    .selectFrom("fables")
    .select(({ fn }) => fn.countAll<number>().as("count"))
    .where("user_id", "=", userId)
    .executeTakeFirstOrThrow();
  return count;
}
