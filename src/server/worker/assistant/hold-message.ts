import { sql } from "kysely";

import { currentDatabase, transact } from "../../current-database.ts";
import { holdPerson } from "../../people.ts";
import { isHeld } from "../claims.ts";
import type { TakenMessage } from "./take-message.ts";

export type HeldMessage = { sessionId: string; callsLeft: number };

export async function changeWhileHeld<Result>(
  { claim, userId }: TakenMessage,
  change: (held: HeldMessage | null) => Promise<Result>,
): Promise<Result> {
  return transact(async () => {
    const hasAccount = await holdPerson(userId);
    return change(hasAccount ? await holdMessage(claim) : null);
  });
}

async function holdMessage(claim: string): Promise<HeldMessage | null> {
  const { rows } = await sql<HeldMessage>`
    SELECT session_id AS "sessionId", calls_allowed - calls AS "callsLeft" FROM assistant_messages AS message
    WHERE message.state = 'asking' AND ${isHeld("message", claim)}
    FOR UPDATE
  `.execute(currentDatabase());
  return rows[0] ?? null;
}
