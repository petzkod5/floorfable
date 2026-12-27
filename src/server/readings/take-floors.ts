import { sql } from "kysely";

import type { TakenFloor } from "../../lib/fable.ts";
import { currentDatabase } from "../current-database.ts";

export async function takeFloors(userId: string, floors: TakenFloor[]): Promise<void> {
  if (floors.length === 0) {
    return;
  }
  const readings = floors.map(({ reading }) => reading);
  const positions = floors.map(({ position }) => position);
  await sql`
    UPDATE reading_tasks SET in_fable = true
    WHERE user_id = ${userId} AND state = 'done'
      AND (reading_id, position) IN (SELECT * FROM unnest(${readings}::uuid[], ${positions}::integer[]))
  `.execute(currentDatabase());
}
