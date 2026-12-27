import { AnthropicError, APIConnectionError, APIError, APIUserAbortError, CredentialsError } from "@anthropic-ai/sdk";

import type { ReadingProblem } from "../../lib/readings.ts";

export type ClaudeProblem = Exclude<ReadingProblem, "unusable-plan" | "unreadable-picture" | "signed-out">;

type Explanation = { problem: ClaudeProblem; advice: string | null };
type Sign = Explanation & { matches: (error: APIError) => boolean };

const OUT_OF_MONEY = /billing_error|spend[ _]limit|usage limit|credit[ _]balance/iu;

const NO_KEY: Explanation = {
  problem: "misconfigured",
  advice:
    "There is no key for Claude. On your own computer, run ant auth login or set ANTHROPIC_API_KEY in .env.local. On a server, set ANTHROPIC_API_KEY in the environment of the worker. Then restart it.",
};
const KEY_REFUSED: Explanation = {
  problem: "misconfigured",
  advice:
    "Claude refused the key. Check it and its workspace at https://platform.claude.com/keys/api-keys. On your own computer, run ant auth login or correct ANTHROPIC_API_KEY in .env.local. On a server, correct ANTHROPIC_API_KEY in the environment of the worker. Then restart it.",
};
const SPENT: Explanation = {
  problem: "spend-limit",
  advice:
    "Claude reads nothing more, because a spend limit was reached or the credit ran out. In the Claude Console, raise the limit of the organization (https://platform.claude.com/spending/spend-limits) or of the workspace, or add credit under Billing. The cause below says which.",
};
const UNREACHABLE: Explanation = {
  problem: "unreachable",
  advice:
    "Claude couldn't be reached, or had a problem of its own. Check the server's connection to the internet and ANTHROPIC_BASE_URL, if set.",
};
const BUSY: Explanation = { problem: "busy", advice: null };
const REFUSED: Explanation = {
  problem: "misconfigured",
  advice: "Claude refused a request that Floorfable made. The cause below says why.",
};

const SIGNS_MOST_SPECIFIC_FIRST: Sign[] = [
  { ...UNREACHABLE, matches: (error) => error instanceof APIConnectionError },
  { ...SPENT, matches: isOutOfMoney },
  { ...KEY_REFUSED, matches: ({ status, type }) => status === 401 || type === "authentication_error" },
  { ...KEY_REFUSED, matches: ({ status, type }) => status === 403 || type === "permission_error" },
  { ...BUSY, matches: ({ status, type }) => status === 429 || type === "rate_limit_error" },
  { ...BUSY, matches: ({ status, type }) => status === 529 || type === "overloaded_error" },
  { ...UNREACHABLE, matches: ({ status, type }) => (status ?? 0) >= 500 || type === "api_error" },
];

export class ClaudeError extends Error {
  override name = "ClaudeError";
  readonly problem: ClaudeProblem;
  readonly advice: string | null;

  constructor({ problem, advice }: Explanation, options?: ErrorOptions) {
    super(advice ?? problem, options);
    this.problem = problem;
    this.advice = advice;
  }
}

export function toClaudeError(error: unknown): unknown {
  if (!(error instanceof AnthropicError) || error instanceof APIUserAbortError) {
    return error;
  }
  return new ClaudeError(explain(error), { cause: error });
}

export function mayQuoteAnAnswer(error: Error): boolean {
  return error instanceof AnthropicError && !isFromTheApi(error);
}

export function isOurMistake({ problem, cause }: ClaudeError): boolean {
  const isClaudes = cause === undefined || cause instanceof AnthropicError || cause instanceof SyntaxError;
  return problem === "bad-answer" && !isClaudes;
}

function explain(error: AnthropicError): Explanation {
  if (error instanceof CredentialsError) {
    return NO_KEY;
  }
  if (isFromTheApi(error)) {
    return SIGNS_MOST_SPECIFIC_FIRST.find(({ matches }) => matches(error)) ?? REFUSED;
  }
  return UNREACHABLE;
}

function isFromTheApi(error: AnthropicError): error is APIError {
  return error instanceof APIError;
}

function isOutOfMoney({ status, headers, type, errorCode, apiMessage }: APIError): boolean {
  const passesByItself = headers?.has("retry-after") === true;
  return !passesByItself && (status === 402 || OUT_OF_MONEY.test([type, errorCode, apiMessage].join("\n")));
}
