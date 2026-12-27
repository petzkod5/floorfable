import { sql } from "kysely";

import { currentDatabase, transact } from "../current-database.ts";

const MOST_KEPT = 1000;
const AT_ONCE = 10_000;

export async function forgetEndedReadings(userId: string, isMine: () => Promise<boolean>): Promise<void> {
  const forgotten = await transact(async () => ((await isMine()) ? forgetOldest(userId) : 0));
  if (forgotten === AT_ONCE) {
    await forgetEndedReadings(userId, isMine);
  }
}

async function forgetOldest(userId: string): Promise<number> {
  const { numAffectedRows } = await sql`
    DELETE FROM readings WHERE user_id = ${userId} AND id IN (
      SELECT id FROM readings
      WHERE user_id = ${userId} AND ended_at IS NOT NULL AND ended_at <= greatest(
        clock_timestamp() - interval '30 days',
        (
          SELECT ended_at FROM readings WHERE user_id = ${userId} AND ended_at IS NOT NULL
          ORDER BY ended_at DESC OFFSET ${MOST_KEPT} LIMIT 1
        )
      )
      ORDER BY ended_at LIMIT ${AT_ONCE}
    )
  `.execute(currentDatabase());
  return Number(numAffectedRows);
}
