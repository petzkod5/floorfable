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
import { recordUse } from "./usage/record-use.ts";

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
  "drawn_id",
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

function floorOf({
  name,
  storey,
  plan,
  arrangement,
  width,
  height,
  ...floor
}: FloorRow): Omit<FloorRow, "picture_id" | "built_in_picture" | "drawn_id"> & { picture: object } {
  return { name, storey, plan, arrangement, width, height, picture: pictureOf(floor) };
}

function pictureOf({
  picture_id: id,
  drawn_id: drawn,
  built_in_picture: builtIn,
}: Pick<FloorRow, "picture_id" | "built_in_picture" | "drawn_id">): object {
  if (id !== null) {
    return { id };
  }
  return drawn === null ? { builtIn } : { drawn };
}

export async function deleteFable(user: SignedInUser, id: string): Promise<boolean | "signed-out" | typeof BUSY> {
  const fable = { userId: user.id, id };
  const outcome = await changeOwnReadings(user, async (log) => {
    const { numDeletedRows } = await currentDatabase()
      .deleteFrom("fables")
      .where(isAt(fable))
      .executeTakeFirstOrThrow();
    const isDeleted = numDeletedRows === 1n;
    await (isDeleted ? endReadingsFor(fable, log) : null);
    return isDeleted;
  });
  if (outcome === true) {
    recordUse({ userId: user.id, what: { name: "fable-deleted" } });
  }
  return outcome;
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
