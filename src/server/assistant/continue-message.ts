import type { BetaImageBlockParam, BetaTextBlockParam } from "@anthropic-ai/sdk/resources/beta/messages";

import { CALLS_IN_A_ROW, isUnfinished } from "../../lib/assistant/conversation.ts";
import type { ActionResult, Results, Unreported } from "../../lib/assistant/conversation.ts";
import type { Turn } from "../assistant-tables.ts";
import type { SignedInUser } from "../people.ts";
import { changeOwnMessage } from "./change-message.ts";
import type { Refusal, StoredMessage } from "./change-message.ts";

const MOST_PICTURES = 5;
const MOST_EXCHANGED = 4_000_000;
const NO_MORE_PICTURES = "There were too many pictures for one message. Go by descriptions from here on.";

export async function takeResults(
  user: SignedInUser,
  id: string,
  { round, results }: Results,
): Promise<"changed" | Refusal> {
  return changeOwnMessage(user, id, (message) => {
    if (message.state !== "acting" || message.round !== round) {
      return message.round > round || (message.round === round && message.state !== "acting") ? "known" : "outdated";
    }
    if (!answersAll(message, results)) {
      return "outdated";
    }
    const exchange = JSON.stringify([...message.exchange, toTurn(message.exchange, results)]);
    const done = { steps: JSON.stringify([...message.steps, ...results.map(({ step }) => step)]), wanted: "[]" };
    if (exchange.length > MOST_EXCHANGED) {
      return { ...done, state: "failed", problem: "too-detailed", exchange: "[]" };
    }
    const hasCallsLeft = message.calls < message.calls_allowed;
    return { ...done, state: hasCallsLeft ? "waiting" : "paused", exchange, session_id: user.sessionId };
  });
}

export async function goOn(user: SignedInUser, id: string): Promise<"changed" | Refusal> {
  return changeOwnMessage(user, id, ({ state, calls }) => {
    if (state !== "paused") {
      return isUnfinished({ state }) ? "known" : "outdated";
    }
    return { state: "waiting", calls_allowed: calls + CALLS_IN_A_ROW, session_id: user.sessionId };
  });
}

export async function stopMessage(
  user: SignedInUser,
  id: string,
  { round, steps }: Unreported,
): Promise<"changed" | Refusal> {
  return changeOwnMessage(user, id, (message) => {
    if (!isUnfinished(message) && message.state !== "paused") {
      return "known";
    }
    const isUnreported = message.state === "acting" && message.round === round;
    return {
      state: "stopped",
      steps: JSON.stringify([...message.steps, ...(isUnreported ? steps : [])]),
      exchange: "[]",
      wanted: "[]",
    };
  });
}

function answersAll({ wanted }: StoredMessage, results: ActionResult[]): boolean {
  return wanted.length === results.length && wanted.every(({ id }, index) => results[index]?.id === id);
}

function toTurn(exchange: Turn[], results: ActionResult[]): Turn {
  const pictures = exchange.flatMap(({ content }) => content).filter((block) => holdsPicture(block)).length;
  return {
    role: "user",
    content: results.map(({ id, step, answer, picture }, index) => {
      const taken = pictures + results.slice(0, index).filter((result) => result.picture !== null).length;
      return {
        type: "tool_result",
        tool_use_id: id,
        is_error: step.outcome === "refused",
        content: [toText(answer), ...pictureBlocks(picture, taken < MOST_PICTURES)],
      };
    }),
  };
}

function holdsPicture(block: Turn["content"][number]): boolean {
  return (
    block.type === "tool_result" && Array.isArray(block.content) && block.content.some((part) => part.type === "image")
  );
}

function pictureBlocks(picture: string | null, hasRoom: boolean): (BetaImageBlockParam | BetaTextBlockParam)[] {
  if (picture === null) {
    return [];
  }
  return hasRoom
    ? [{ type: "image", source: { type: "base64", media_type: "image/png", data: picture } }]
    : [toText(NO_MORE_PICTURES)];
}

function toText(text: string): BetaTextBlockParam {
  return { type: "text", text };
}
