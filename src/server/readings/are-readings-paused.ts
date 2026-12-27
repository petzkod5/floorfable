import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";

export async function areReadingsPaused(): Promise<boolean> {
  const { rows } = await sql<{ isPaused: boolean }>`
    SELECT at < clock_timestamp() - interval '1 minute' AS "isPaused" FROM worker_seen
  `.execute(currentDatabase());
  return rows[0]?.isPaused ?? true;
}
