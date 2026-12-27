import { sql } from "kysely";
import { ZodError } from "zod";

import { currentDatabase } from "../current-database.ts";
import { requireDiskSpace } from "../disk-space.ts";
import { assertStillMigrated } from "../migrate.ts";
import { areReadingsPaused } from "../readings/are-readings-paused.ts";
import { readSettings } from "../settings.ts";
import { transactBriefly } from "./brief-transaction.ts";
import { EVERY_COLUMN } from "./every-column.ts";

type Findings = { damagedSettings: ZodError | null; isWorkerSeen: boolean };

const LAST_CHECK = "last_health_check";

const FIRST_ROWS = sql.join(
  Object.entries(EVERY_COLUMN).map(
    ([table, columns]) => sql`
      (SELECT 1 FROM (SELECT NULL::tid AS ctid) AS only_for_views CROSS JOIN LATERAL (
        SELECT ${sql.join(Object.keys(columns).map((column) => sql.ref(`${table}.${column}`)))}
        FROM ${sql.table(table)} WHERE ctid < '(1,0)' LIMIT 1
      ) AS first_row)`,
  ),
  sql` UNION ALL `,
);

export async function checkDatabase(): Promise<Findings> {
  return transactBriefly(async () => {
    await assertStillMigrated(currentDatabase());
    await FIRST_ROWS.execute(currentDatabase());
    await requireDiskSpace();
    await noteCheck();
    return { damagedSettings: await findDamagedSettings(), isWorkerSeen: !(await areReadingsPaused()) };
  });
}

async function noteCheck(): Promise<void> {
  await sql`
    INSERT INTO settings (name, value) VALUES (${LAST_CHECK}, clock_timestamp()::text)
    ON CONFLICT (name) DO UPDATE SET value = excluded.value
  `.execute(currentDatabase());
}

async function findDamagedSettings(): Promise<ZodError | null> {
  try {
    await readSettings();
    return null;
  } catch (error) {
    if (error instanceof ZodError) {
      return error;
    }
    throw error;
  }
}
