import type { AssistantProblem } from "../../../lib/assistant/conversation.ts";
import { AppError } from "../../app-error.ts";
import { SignedOutError } from "../../signed-out-error.ts";

export const PAUSED = "The assistant isn't running right now. It will answer by itself once it is.";
export const OTHER_HOME = "Another home was opened, so the assistant stopped.";
export const NOT_ANSWERING = "Floorfable isn't answering. Trying again.";
export const NOT_SAVED =
  "The assistant works on a saved home, and this one couldn't be saved. What you typed is still here.";
const SIGNED_OUT = "You were signed out, so the assistant stopped. Sign in again, then ask again.";

const WORDS: Record<AssistantProblem, string> = {
  busy: "Claude is busy right now. Ask again in a few minutes.",
  unreachable: "Claude can't be reached right now. Ask again in a few minutes.",
  "spend-limit": "The money for Claude has run out for now, so the assistant can't answer. Your Fables are safe.",
  misconfigured: "The assistant can't answer right now. Ask again later. Your Fables are safe.",
  declined: "Claude declined to answer this. Try to ask it differently.",
  "too-detailed": "This took more than fits into one answer. Ask for a smaller part of it.",
  "bad-answer": "The answer came back incomplete. Ask again.",
  "signed-out": "You were signed out before this was answered. Ask again.",
  interrupted: "Something interrupted this answer. Ask again.",
};

export function describeProblem(problem: AssistantProblem | null): string {
  return WORDS[problem ?? "interrupted"];
}

export function explain(error: unknown): string {
  if (error instanceof SignedOutError) {
    return SIGNED_OUT;
  }
  if (error instanceof AppError) {
    return error.message;
  }
  console.error(error);
  return "Something went wrong with the assistant. Ask again.";
}
