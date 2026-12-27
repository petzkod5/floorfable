import { ZodError } from "zod";

import { ClaudeError, isOurMistake, mayQuoteAnAnswer } from "../ai/claude-error.ts";

const QUIET_MS = 10_000;
const lastReports = new Map<string, number>();

export function reportProblem(what: string, error: unknown): void {
  const words = `${what}: ${describe(error)}`;
  const now = performance.now();
  for (const [reported, at] of lastReports) {
    if (now - at > QUIET_MS) {
      lastReports.delete(reported);
    }
  }
  if (!lastReports.has(words)) {
    lastReports.set(words, now);
    console.error(words);
  }
}

function describe(error: unknown, isAboutAnAnswer = false): string {
  if (!(error instanceof Error)) {
    return "for an unknown reason";
  }
  const words = isAboutAnAnswer || mayQuoteAPlan(error) ? withoutMessage(error) : (error.stack ?? error.name);
  const isOurs = error instanceof ClaudeError && isOurMistake(error);
  return error.cause === undefined ? words : `${words}\nCaused by ${describe(error.cause, isOurs)}`;
}

function withoutMessage({ name, message, stack = "" }: Error): string {
  const start = stack.lastIndexOf(message);
  return start === -1 ? name : `${name}${stack.slice(start + message.length)}`;
}

function mayQuoteAPlan(error: Error): boolean {
  return error instanceof SyntaxError || error instanceof ZodError || mayQuoteAnAnswer(error);
}
