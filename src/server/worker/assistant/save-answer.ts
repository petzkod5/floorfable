import { sql } from "kysely";
import type { UpdateObject } from "kysely";

import { assistantProblemSchema } from "../../../lib/assistant/conversation.ts";
import type { AssistantProblem } from "../../../lib/assistant/conversation.ts";
import type { ReadingProblem } from "../../../lib/readings.ts";
import { currentDatabase } from "../../current-database.ts";
import type { Tables } from "../../tables.ts";
import type { Heard } from "../ask-claude.ts";
import { completeCall } from "../save-outcome.ts";
import { changeWhileHeld } from "./hold-message.ts";
import type { Answer } from "./read-answer.ts";
import type { TakenMessage } from "./take-message.ts";

type Changes = UpdateObject<Tables, "assistant_messages">;
type Ending = { state: "done"; answer: string } | { state: "failed"; problem: AssistantProblem };

const NOTHING_LEFT_TO_DO = { exchange: "[]", wanted: "[]" };

export async function saveAnswer(message: TakenMessage, callId: string, heard: Heard<Answer>): Promise<void> {
  await changeWhileHeld(message, async (held) => {
    await completeCall({ id: callId }, heard.cost);
    if (!held) {
      return;
    }
    if ("problem" in heard) {
      await endMessage(message, { state: "failed", problem: toAssistantProblem(heard.problem) });
    } else if (heard.content.kind === "said") {
      await endMessage(message, { state: "done", answer: heard.content.words });
    } else {
      await handToBrowser(message, heard.content);
    }
  });
}

export async function endMessage(message: TakenMessage, ending: Ending): Promise<void> {
  await letGoWith(message, { ...ending, ...NOTHING_LEFT_TO_DO });
}

async function handToBrowser(
  message: TakenMessage,
  { wanted, content }: Extract<Answer, { kind: "wants" }>,
): Promise<void> {
  await letGoWith(message, {
    state: "acting",
    round: sql<number>`round + 1`,
    wanted: JSON.stringify(wanted),
    exchange: JSON.stringify([...message.exchange, { role: "assistant", content }]),
  });
}

async function letGoWith({ claim }: TakenMessage, changes: Changes): Promise<void> {
  await currentDatabase()
    .updateTable("assistant_messages")
    .set({ ...changes, claim: null, lease_until: null, since: sql<Date>`clock_timestamp()` })
    .where("claim", "=", claim)
    .execute();
}

function toAssistantProblem(problem: ReadingProblem): AssistantProblem {
  return assistantProblemSchema.safeParse(problem).data ?? "bad-answer";
}
