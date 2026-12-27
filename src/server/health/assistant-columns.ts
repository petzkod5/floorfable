import type { AssistantTables } from "../assistant-tables.ts";
import type { ColumnsOf } from "./columns-of.ts";

export const ASSISTANT_COLUMNS: ColumnsOf<AssistantTables> = {
  assistant_messages: {
    user_id: true,
    id: true,
    fable_id: true,
    session_id: true,
    words: true,
    state: true,
    round: true,
    calls: true,
    calls_allowed: true,
    exchange: true,
    wanted: true,
    steps: true,
    answer: true,
    problem: true,
    claim: true,
    lease_until: true,
    asked_at: true,
    since: true,
  },
};
