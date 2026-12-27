import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import { currentDatabase } from "../../current-database.ts";
import { findSessionsLetIn } from "../../people.ts";
import { NEW_LEASE } from "../claims.ts";
import { changeWhileHeld } from "./hold-message.ts";
import { endMessage } from "./save-answer.ts";
import type { TakenMessage } from "./take-message.ts";

export async function admitMessage(message: TakenMessage, model: string): Promise<string | null> {
  return changeWhileHeld(message, async (held) => {
    if (!held) {
      return null;
    }
    const signedIn = await findSessionsLetIn(message.userId, [held.sessionId]);
    if (signedIn.length === 0) {
      await endMessage(message, { state: "failed", problem: "signed-out" });
      return null;
    }
    if (held.callsLeft < 1) {
      throw new Error("A message waits for Claude although its calls are used up.");
    }
    return addCall(message, model);
  });
}

async function addCall({ userId, id, claim }: TakenMessage, model: string): Promise<string> {
  const database = currentDatabase();
  const callId = randomUUID();
  await sql`UPDATE assistant_messages SET calls = calls + 1 WHERE claim = ${claim}`.execute(database);
  await database
    .insertInto("claude_calls")
    .values({ id: callId, user_id: userId, question_id: id, model, claim, lease_until: NEW_LEASE })
    .execute();
  return callId;
}
