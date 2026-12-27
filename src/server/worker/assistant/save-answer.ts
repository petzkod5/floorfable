import { sql } from "kysely";
import type { UpdateObject } from "kysely";

import { assistantProblemSchema } from "../../../lib/assistant/conversation.ts";
import type { AssistantProblem } from "../../../lib/assistant/conversation.ts";
import type { HeardCall } from "../../ai/ask-claude.ts";
import { completeCall } from "../../ai/calls.ts";
import type { Outcome } from "../../ai/calls.ts";
import type { TalkAnswer } from "../../ai/talk.ts";
import { currentDatabase } from "../../current-database.ts";
import type { Tables } from "../../tables.ts";
import { changeWhileHeld } from "./hold-message.ts";
import type { TakenMessage } from "./take-message.ts";

type Changes = UpdateObject<Tables, "assistant_messages">;
type Ending = { state: "done"; answer: string } | { state: "failed"; problem: AssistantProblem };

const NOTHING_LEFT_TO_DO = { exchange: "[]", wanted: "[]" };

export async function saveAnswer(message: TakenMessage, heard: HeardCall<TalkAnswer>): Promise<void> {
  await changeWhileHeld(message, async (held) => {
    await completeCall(heard);
    if (!held) {
      return;
    }
    if (heard.outcome !== "answered") {
      await endMessage(message, { state: "failed", problem: toAssistantProblem(heard.outcome) });
    } else if (heard.answer.kind === "said") {
      await endMessage(message, { state: "done", answer: heard.answer.words });
    } else {
      await handToBrowser(message, heard.answer);
    }
  });
}

export async function endMessage(message: TakenMessage, ending: Ending): Promise<void> {
  await letGoWith(message, { ...ending, ...NOTHING_LEFT_TO_DO });
}

async function handToBrowser(
  message: TakenMessage,
  { wanted, content }: Extract<TalkAnswer, { kind: "wants" }>,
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

function toAssistantProblem(outcome: Outcome): AssistantProblem {
  const problem = outcome === "cancelled" ? "interrupted" : outcome;
  return assistantProblemSchema.safeParse(problem).data ?? "bad-answer";
}
