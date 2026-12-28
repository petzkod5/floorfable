import { sql } from "kysely";

import { withPatientDatabase } from "../database.ts";
import { requireSetting } from "../env.ts";

const BACKUP_LOCK = 211_000_001;

export async function oneAtATime<Result>(work: () => Promise<Result>): Promise<Result> {
  return withPatientDatabase(requireSetting("DATABASE_URL"), async (database) =>
    database.connection().execute(async (connection) => {
      const { rows } = await sql<{ isFree: boolean }>`
        SELECT pg_try_advisory_lock(${BACKUP_LOCK}) AS "isFree"
      `.execute(connection);
      if (rows[0]?.isFree !== true) {
        throw new Error("Another backup is still being made.");
      }
      try {
        return await work();
      } finally {
        await sql`SELECT pg_advisory_unlock(${BACKUP_LOCK})`.execute(connection);
      }
    }),
  );
}
