import type { Expression, ExpressionBuilder, SqlBool } from "kysely";
import { z } from "zod";

import type { BUSY } from "../lib/auth-messages.ts";
import { fableSchema, MAX_FABLES } from "../lib/fable.ts";
import type { Fable, FableSummary } from "../lib/fable.ts";
import { currentDatabase } from "./current-database.ts";
import type { Tables } from "./tables.ts";
import { takeTurn } from "./turns.ts";

export type Address = { userId: string; id: string };
type Picture = { data: Uint8Array<ArrayBuffer>; type: string };

const idSchema = z.uuid();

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
    .select(["name", "storey", "plan", "arrangement", "width", "height"])
    .where(isAt({ userId, id }))
    .orderBy("position")
    .execute();
  if (!main) {
    return null;
  }
  const { name, storey, roof, updated_at: updatedAt, ...fable } = main;
  const otherFloors = others.map((floor) => ({
    name: floor.name,
    storey: floor.storey,
    plan: floor.plan,
    arrangement: floor.arrangement,
    width: floor.width,
    height: floor.height,
  }));
  const house = name === null ? null : { name, storey, roof, otherFloors };
  return fableSchema.parse({ ...fable, house, updatedAt: updatedAt.getTime() });
}

export async function getPicture(userId: string, id: string, floor = 0): Promise<Picture | null> {
  const found = await currentDatabase()
    .selectFrom("fables")
    .innerJoin("fable_floors", "fable_id", "id")
    .select(["picture", "picture_type"])
    .where(isAt({ userId, id }))
    .where("position", "=", floor)
    .executeTakeFirst();
  return found ? { data: new Uint8Array(found.picture), type: found.picture_type } : null;
}

export async function deleteFable(userId: string, id: string): Promise<boolean | typeof BUSY> {
  return takeTurn(userId, async () => {
    const { numDeletedRows } = await currentDatabase()
      .deleteFrom("fables")
      .where(isAt({ userId, id }))
      .executeTakeFirstOrThrow();
    return numDeletedRows === 1n;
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
