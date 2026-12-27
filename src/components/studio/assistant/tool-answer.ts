import { MOST_DESCRIBED } from "../../../lib/assistant/conversation.ts";
import type { ActionResult, Step } from "../../../lib/assistant/conversation.ts";

export type ToolAnswer = Pick<ActionResult, "step" | "answer" | "picture">;

const MOST_STEP_WORDS = 300;
const TOO_LONG = "That's too much for one answer. Ask for a single room, or for less.";

export function answerWith(outcome: Step["outcome"], words: string, facts: unknown): ToolAnswer {
  const answer = JSON.stringify(facts);
  return answer.length > MOST_DESCRIBED
    ? refuseWith("Looked at too much at once", TOO_LONG)
    : { step: { outcome, words: tidied(words) }, answer, picture: null };
}

export function refuseWith(words: string, reason: string): ToolAnswer {
  const answer = JSON.stringify({ refused: reason }).slice(0, MOST_DESCRIBED);
  return { step: { outcome: "refused", words: tidied(words) }, answer, picture: null };
}

function tidied(words: string): string {
  const clean = words.replaceAll("\0", "");
  const short = clean.length > MOST_STEP_WORDS ? `${clean.slice(0, MOST_STEP_WORDS)}…` : clean;
  return `${short.charAt(0).toUpperCase()}${short.slice(1)}`;
}
