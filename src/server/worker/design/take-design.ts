import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import { currentDatabase, transact } from "../../current-database.ts";
import { holdTaking } from "../../locks.ts";
import { CALLS_UNDER_WAY, NEW_LEASE } from "../claims.ts";

export type TakenDesign = { claim: string; id: string; userId: string; sessionId: string };

export async function takeDesign(callsAtOnce: number): Promise<TakenDesign | null> {
  const claim = randomUUID();
  const { rows } = await transact(async () => {
    await holdTaking("questions");
    return sql<TakenDesign>`
      UPDATE designs
      SET state = 'asking', step = 'planning', claim = ${claim}, lease_until = ${NEW_LEASE},
        asking_since = clock_timestamp()
      WHERE (user_id, id) = (
        SELECT user_id, id FROM designs
        WHERE state = 'waiting' AND ${CALLS_UNDER_WAY} < ${callsAtOnce}
        ORDER BY asked_at, id
        LIMIT 1 FOR UPDATE SKIP LOCKED
      )
      RETURNING claim, id, user_id AS "userId", session_id AS "sessionId"
    `.execute(currentDatabase());
  });
  return rows[0] ?? null;
}
