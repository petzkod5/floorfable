import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";

export const MOST_CALLS = 120;
export const CALLS_LAST_SECONDS = 60;

export async function countCall(userId: string, now = Date.now()): Promise<boolean> {
  const isOver = sql<boolean>`app_calls.since <= ${new Date(now - CALLS_LAST_SECONDS * 1000)}`;
  const counted = await currentDatabase()
    .insertInto("app_calls")
    .values({ user_id: userId, since: new Date(now), count: 1 })
    .onConflict((conflict) =>
      conflict
        .column("user_id")
        .doUpdateSet({
          since: sql`CASE WHEN ${isOver} THEN excluded.since ELSE app_calls.since END`,
          count: sql`CASE WHEN ${isOver} THEN 1 ELSE app_calls.count + 1 END`,
        })
        .where((eb) => eb.or([isOver, eb("app_calls.count", "<", MOST_CALLS)])),
    )
    .returning("count")
    .executeTakeFirst();
  return counted !== undefined;
}
