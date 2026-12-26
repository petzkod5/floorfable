import { AnthropicError, APIConnectionError, APIError, APIUserAbortError, CredentialsError } from "@anthropic-ai/sdk";

import { READING_PROBLEMS } from "./reading-problems.ts";
import type { ReadingProblem } from "./reading-problems.ts";

type Sign = { problem: ReadingProblem; matches: (error: APIError) => boolean };

const OUT_OF_MONEY = /billing_error|spend[ _]limit|usage limit|credit[ _]balance/iu;

const SIGNS_MOST_SPECIFIC_FIRST: Sign[] = [
  { problem: "unreachable", matches: (error) => error instanceof APIConnectionError },
  { problem: "paused", matches: isOutOfMoney },
  { problem: "key-refused", matches: ({ status, type }) => status === 401 || type === "authentication_error" },
  { problem: "key-refused", matches: ({ status, type }) => status === 403 || type === "permission_error" },
  { problem: "busy", matches: ({ status, type }) => status === 429 || type === "rate_limit_error" },
  { problem: "overloaded", matches: ({ status, type }) => status === 529 || type === "overloaded_error" },
  { problem: "unreachable", matches: ({ status, type }) => (status ?? 0) >= 500 || type === "api_error" },
];

export class ClaudeError extends Error {
  override name = "ClaudeError";
  readonly problem: ReadingProblem;

  constructor(problem: ReadingProblem, options?: ErrorOptions) {
    const { advice, words } = READING_PROBLEMS[problem];
    super(advice ?? words, options);
    this.problem = problem;
  }
}

export function toClaudeError(error: unknown): unknown {
  if (!(error instanceof AnthropicError) || error instanceof APIUserAbortError) {
    return error;
  }
  return new ClaudeError(findProblem(error), { cause: error });
}

function findProblem(error: AnthropicError): ReadingProblem {
  if (error instanceof CredentialsError) {
    return "no-key";
  }
  if (isFromTheApi(error)) {
    return SIGNS_MOST_SPECIFIC_FIRST.find(({ matches }) => matches(error))?.problem ?? "failed";
  }
  return "unreachable";
}

function isFromTheApi(error: AnthropicError): error is APIError {
  return error instanceof APIError;
}

function isOutOfMoney({ status, headers, type, errorCode, apiMessage }: APIError): boolean {
  const passesByItself = headers?.has("retry-after") === true;
  return !passesByItself && (status === 402 || OUT_OF_MONEY.test([type, errorCode, apiMessage].join("\n")));
}
