import type { HeardCall } from "../../ai/ask-claude.ts";
import type { TalkAnswer } from "../../ai/talk.ts";
import { inDollars, inSeconds } from "../../log-words.ts";
import type { TakenMessage } from "./take-message.ts";

export function printCall({ id: messageId }: TakenMessage, heard: HeardCall<TalkAnswer>, startedAt: number): void {
  const { id, outcome, cost, endedAt } = heard;
  const isFailed = outcome !== "answered" && outcome !== "cancelled";
  const ending = isFailed ? `failed: ${outcome}` : outcome;
  const price = cost ? `cost ${inDollars(cost.dollars)}` : "without a known price";
  console.info(`Call ${id} for message ${messageId} ${ending}. Took ${inSeconds(endedAt - startedAt)}, ${price}`);
}
