import { sql } from "kysely";

import type { RecordCall, Recorded } from "../../ai/calls.ts";
import { currentDatabase } from "../../current-database.ts";
import { findSessionsLetIn } from "../../people.ts";
import { changeWhileHeld } from "./hold-message.ts";
import { endMessage } from "./save-answer.ts";
import type { TakenMessage } from "./take-message.ts";

export async function admitMessage(message: TakenMessage, record: RecordCall): Promise<Recorded | "not-needed"> {
  return changeWhileHeld(message, async (held) => {
    if (!held) {
      return "not-needed";
    }
    const signedIn = await findSessionsLetIn(message.userId, [held.sessionId]);
    if (signedIn.length === 0) {
      await endMessage(message, { state: "failed", problem: "signed-out" });
      return "not-needed";
    }
    if (held.callsLeft < 1) {
      throw new Error("A message waits for Claude although its calls are used up.");
    }
    await countCall(message);
    return record();
  });
}

async function countCall({ claim }: TakenMessage): Promise<void> {
  await sql`UPDATE assistant_messages SET calls = calls + 1 WHERE claim = ${claim}`.execute(currentDatabase());
}
