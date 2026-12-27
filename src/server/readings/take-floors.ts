import { sql } from "kysely";

import type { TakenFloor } from "../../lib/fable.ts";
import { currentDatabase } from "../current-database.ts";

export async function takeFloors(userId: string, floors: TakenFloor[]): Promise<string[]> {
  if (floors.length === 0) {
    return [];
  }
  const readings = floors.map(({ reading }) => reading);
  const positions = floors.map(({ position }) => position);
  await sql`
    UPDATE reading_tasks SET in_fable = true
    WHERE user_id = ${userId} AND state = 'done'
      AND (reading_id, position) IN (SELECT * FROM unnest(${readings}::uuid[], ${positions}::integer[]))
  `.execute(currentDatabase());
  await dropEarlierFailures(userId, floors);
  const known = await currentDatabase()
    .selectFrom("readings")
    .select("id")
    .where("user_id", "=", userId)
    .where("id", "in", readings)
    .execute();
  return known.map(({ id }) => id);
}

async function dropEarlierFailures(userId: string, taken: TakenFloor[]): Promise<void> {
  const readings = taken.map(({ reading }) => reading);
  const positions = taken.map(({ position }) => position);
  await sql`
    UPDATE reading_tasks AS missing SET in_fable = true
    FROM readings AS earlier, reading_tasks AS taken
    JOIN readings AS later ON later.user_id = taken.user_id AND later.id = taken.reading_id
    JOIN pictures AS picture ON picture.id = taken.picture_id
    WHERE missing.user_id = ${userId} AND missing.state = 'failed' AND NOT missing.in_fable
      AND earlier.user_id = missing.user_id AND earlier.id = missing.reading_id
      AND taken.user_id = missing.user_id AND taken.state = 'done'
      AND (taken.reading_id, taken.position) IN (SELECT * FROM unnest(${readings}::uuid[], ${positions}::integer[]))
      AND earlier.fable_id = later.fable_id AND earlier.asked_at < later.asked_at
      AND (missing.picture_id = picture.id OR missing.upload_id = picture.made_from)
  `.execute(currentDatabase());
}
