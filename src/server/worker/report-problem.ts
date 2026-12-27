import { AnthropicError, APIError } from "@anthropic-ai/sdk";
import { ZodError } from "zod";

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

function describe(error: unknown): string {
  if (!(error instanceof Error)) {
    return "for an unknown reason";
  }
  const words = mayQuoteAPlan(error) ? error.name : (error.stack ?? error.name);
  return error.cause === undefined ? words : `${words}\nCaused by ${describe(error.cause)}`;
}

function mayQuoteAPlan(error: Error): boolean {
  const isFromTheApi = error instanceof APIError;
  return (
    error instanceof SyntaxError || error instanceof ZodError || (error instanceof AnthropicError && !isFromTheApi)
  );
}
