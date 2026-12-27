import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import type { Turn } from "../../assistant-tables.ts";
import { currentDatabase, transact } from "../../current-database.ts";
import { holdTaking } from "../../locks.ts";
import { CALLS_UNDER_WAY, NEW_LEASE } from "../claims.ts";

export type TakenMessage = { claim: string; userId: string; id: string; exchange: Turn[] };

export async function takeMessage(callsAtOnce: number): Promise<TakenMessage | null> {
  const claim = randomUUID();
  const { rows } = await transact(async () => {
    await holdTaking("questions");
    return sql<TakenMessage>`
      UPDATE assistant_messages
      SET state = 'asking', claim = ${claim}, lease_until = ${NEW_LEASE}, since = clock_timestamp()
      WHERE (user_id, id) = (
        SELECT user_id, id FROM assistant_messages
        WHERE state = 'waiting' AND ${CALLS_UNDER_WAY} < ${callsAtOnce}
        ORDER BY since, id
        LIMIT 1 FOR UPDATE SKIP LOCKED
      )
      RETURNING claim, user_id AS "userId", id, exchange
    `.execute(currentDatabase());
  });
  return rows[0] ?? null;
}
