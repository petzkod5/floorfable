import { sql } from "kysely";

import { currentDatabase } from "./current-database.ts";

const SMALLEST_MEMORY = "64kB";
const NUMBERS_IN_A_MEGABYTE = 80_000;

export async function requireDiskSpace(): Promise<void> {
  const database = currentDatabase();
  await sql`SELECT set_config('work_mem', ${SMALLEST_MEMORY}, true)`.execute(database);
  await sql`SELECT count(*) FROM generate_series(1, ${sql.lit(NUMBERS_IN_A_MEGABYTE)})`.execute(database);
}
