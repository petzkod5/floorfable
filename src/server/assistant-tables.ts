import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages";
import type { Generated, JSONColumnType } from "kysely";

import type { AssistantProblem, Message, Step, Wanted } from "../lib/assistant/conversation.ts";

type JsonList<Entry> = JSONColumnType<Entry[], string | undefined>;

export type Turn = { role: "user" | "assistant"; content: BetaContentBlockParam[] };

type AssistantMessagesTable = {
  user_id: string;
  id: string;
  fable_id: string;
  session_id: string;
  words: string;
  state: Generated<Message["state"]>;
  round: Generated<number>;
  calls: Generated<number>;
  calls_allowed: number;
  exchange: JSONColumnType<Turn[]>;
  wanted: JsonList<Wanted>;
  steps: JsonList<Step>;
  answer: string | null;
  problem: AssistantProblem | null;
  claim: string | null;
  lease_until: Date | null;
  asked_at: Generated<Date>;
  since: Generated<Date>;
};

export type AssistantTables = { assistant_messages: AssistantMessagesTable };
