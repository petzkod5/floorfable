import { findSetting } from "../env.ts";

const USUAL = "20";

export function readCallsAtOnce(): number {
  const calls = Number(findSetting("CLAUDE_CALLS_AT_ONCE") ?? USUAL);
  if (!Number.isSafeInteger(calls) || calls < 1) {
    throw new Error("CLAUDE_CALLS_AT_ONCE takes a whole number from 1.");
  }
  return calls;
}
