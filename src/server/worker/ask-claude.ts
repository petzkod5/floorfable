import type { ReadingProblem } from "../../lib/readings.ts";
import { costOf } from "../claude-cost.ts";
import type { Cost } from "../claude-cost.ts";
import { ClaudeError } from "../claude-error.ts";
import { readAnswer, sendToClaude } from "../claude.ts";
import type { ClaudeQuestion } from "../claude.ts";
import { READING_PROBLEMS } from "../reading-problems.ts";
import type { Content } from "./judge.ts";
import { reportProblem } from "./report-problem.ts";

export type Heard = { cost: Cost | null } & ({ content: Content } | { problem: ReadingProblem });

const LONGEST_CALL_MS = 10 * 60_000;

export async function hearClaude<Answer>(
  question: ClaudeQuestion<Answer>,
  toContent: (answer: Answer) => Content,
  cancelled: AbortSignal,
): Promise<Heard> {
  let cost: Cost | null = null;
  const tooLong = AbortSignal.timeout(LONGEST_CALL_MS);
  try {
    const message = await sendToClaude(question, AbortSignal.any([cancelled, tooLong]));
    cost = costOf(message, question.settings.model);
    return { cost, content: toContent(readAnswer(question, message)) };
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
  const { name, advice } = READING_PROBLEMS[error.problem];
  if (advice !== undefined) {
    reportProblem("Claude can't read plans", error);
  }
  return name;
}
