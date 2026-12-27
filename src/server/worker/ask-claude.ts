import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages";

import type { ReadingProblem } from "../../lib/readings.ts";
import { costOf } from "../claude-cost.ts";
import type { Cost } from "../claude-cost.ts";
import { ClaudeError } from "../claude-error.ts";
import { readAnswer, sendToClaude } from "../claude.ts";
import type { ClaudeQuestion } from "../claude.ts";
import type { Content } from "./judge.ts";
import { reportProblem } from "./report-problem.ts";

export type Heard<Result = Content> = { cost: Cost | null } & ({ content: Result } | { problem: ReadingProblem });
type Asking<Result> = {
  model: string;
  send: (signal: AbortSignal) => Promise<BetaMessage>;
  read: (message: BetaMessage) => Result;
};

const LONGEST_CALL_MS = 10 * 60_000;

export async function hearClaude<Answer>(
  question: ClaudeQuestion<Answer>,
  toContent: (answer: Answer) => Content,
  cancelled: AbortSignal,
): Promise<Heard> {
  const { model } = question.settings;
  const send = async (signal: AbortSignal): Promise<BetaMessage> => sendToClaude(question, signal);
  return hear({ model, send, read: (message) => toContent(readAnswer(question, message)) }, cancelled);
}

export async function hear<Result>(
  { model, send, read }: Asking<Result>,
  cancelled: AbortSignal,
): Promise<Heard<Result>> {
  let cost: Cost | null = null;
  const tooLong = AbortSignal.timeout(LONGEST_CALL_MS);
  try {
    const message = await send(AbortSignal.any([cancelled, tooLong]));
    cost = costOf(message, model);
    return { cost, content: read(message) };
  } catch (error) {
    if (cancelled.aborted) {
      return { cost, problem: "interrupted" };
    }
    return { cost, problem: tooLong.aborted ? "unreachable" : nameProblem(error) };
  }
}

function nameProblem(error: unknown): ReadingProblem {
  if (!(error instanceof ClaudeError)) {
    reportProblem("A question to Claude failed", error);
    return "interrupted";
  }
  if (error.advice !== null) {
    reportProblem("Claude can't answer", error);
  }
  return error.problem;
}
