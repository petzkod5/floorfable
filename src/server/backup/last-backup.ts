import { sql } from "kysely";

import type { LastBackup } from "../../lib/last-backup.ts";
import { currentDatabase } from "../current-database.ts";

export async function noteGoodBackup(takenAt: Date): Promise<void> {
  await sql`
    INSERT INTO last_backup (taken_at) VALUES (${takenAt})
    ON CONFLICT (is_only_row) DO UPDATE SET taken_at = excluded.taken_at
  `.execute(currentDatabase());
}

export async function readLastBackup(): Promise<LastBackup | null> {
  const { rows } = await sql<{ takenAt: Date; problem: LastBackup["problem"] }>`
    SELECT taken_at AS "takenAt", CASE
      WHEN taken_at > clock_timestamp() THEN 'in-the-future'
      WHEN taken_at < clock_timestamp() - interval '36 hours' THEN 'too-old'
    END AS problem
    FROM last_backup
  `.execute(currentDatabase());
  const [last] = rows;
  return last ? { takenAt: last.takenAt.getTime(), problem: last.problem } : null;
}
