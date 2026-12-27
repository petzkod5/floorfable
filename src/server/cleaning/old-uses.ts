import { sql } from "kysely";

import { currentDatabase, transact } from "../current-database.ts";
import { findLeftOut, isIn } from "../usage/left-out.ts";

const DAY_MS = 24 * 60 * 60_000;

export async function countOldUses(isMine: () => Promise<boolean>): Promise<void> {
  const day = await transact(async () => ((await isMine()) ? countOldestDay() : null));
  if (day !== null) {
    await countOldUses(isMine);
  }
}

async function countOldestDay(): Promise<Date | null> {
  const day = await findOldestDay();
  if (day !== null) {
    await replaceWithCounts(day);
  }
  return day;
}

async function findOldestDay(): Promise<Date | null> {
  const { rows } = await sql<{ day: Date }>`
    SELECT day AT TIME ZONE 'UTC' AS day
    FROM (SELECT date_trunc('day', min(at) AT TIME ZONE 'UTC') AS day FROM usage_events) AS oldest
    WHERE day + interval '13 months' <= clock_timestamp() AT TIME ZONE 'UTC'
  `.execute(currentDatabase());
  return rows[0]?.day ?? null;
}

async function replaceWithCounts(day: Date): Promise<void> {
  const marked = await findLeftOut(false);
  const markedAndAdmins = await findLeftOut(true);
  await sql`
    WITH old AS (
      DELETE FROM usage_events WHERE at >= ${day} AND at < ${new Date(day.getTime() + DAY_MS)}
      RETURNING name, user_id
    )
    INSERT INTO usage_days AS counted (day, name, times, times_without_admins)
    SELECT (${day}::timestamptz AT TIME ZONE 'UTC')::date, name,
      count(*) FILTER (WHERE NOT ${isIn(marked, sql`user_id`)}),
      count(*) FILTER (WHERE NOT ${isIn(markedAndAdmins, sql`user_id`)})
    FROM old GROUP BY name
    ON CONFLICT (day, name) DO UPDATE SET times = counted.times + excluded.times,
      times_without_admins = counted.times_without_admins + excluded.times_without_admins
  `.execute(currentDatabase());
}
