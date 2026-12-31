import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";

const LONGEST_ACTING = sql`interval '3 minutes'`;

export async function endForgotten(userId: string): Promise<void> {
  await sql`
    UPDATE assistant_messages
    SET state = 'failed', problem = 'interrupted', claim = NULL, lease_until = NULL, exchange = '[]', wanted = '[]',
      since = clock_timestamp()
    WHERE user_id = ${userId} AND (
      (state = 'asking' AND lease_until <= clock_timestamp())
      OR (state = 'acting' AND since <= clock_timestamp() - ${LONGEST_ACTING})
    )
  `.execute(currentDatabase());
}
