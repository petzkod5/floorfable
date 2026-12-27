import { randomUUID } from "node:crypto";

import { Anthropic } from "@anthropic-ai/sdk";
import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages";

import { BEFORE_A_CALL, keepTrying } from "../worker/keep-trying.ts";
import { reportProblem } from "../worker/report-problem.ts";
import { getLeave } from "./calls.ts";
import type { Admit, Purpose } from "./calls.ts";
import { costOf } from "./claude-cost.ts";
import type { Cost } from "./claude-cost.ts";
import { ClaudeError, isOurMistake, toClaudeError } from "./claude-error.ts";
import type { ClaudeProblem } from "./claude-error.ts";
import { MAX_REPLY_TOKENS, readAnswer } from "./claude.ts";
import type { ClaudeQuestion } from "./claude.ts";

type Heard<Answer> = { endedAt: number } & (
  | { outcome: "answered"; answer: Answer; cost: Cost }
  | { outcome: "cancelled" | ClaudeProblem; cost: Cost | null }
);
export type HeardCall<Answer> = Heard<Answer> & { id: string };

const LONGEST_CALL_MS = 10 * 60_000;
const WITHOUT_REPEATS_OR_LOG = { maxRetries: 0, logLevel: "off" } as const;

export async function askClaude<Answer, Refusal>(
  question: ClaudeQuestion<Answer>,
  purpose: Purpose,
  admit: Admit<Refusal>,
  cancelled: AbortSignal,
): Promise<HeardCall<Answer> | { refusal: Refusal }> {
  const call = { ...purpose, ...question.settings, id: randomUUID() };
  const refused = await keepTrying(async () => getLeave(call, admit), BEFORE_A_CALL);
  return refused ?? { ...(await hear(question, cancelled)), id: call.id };
}

export async function askForEval<Answer>(question: ClaudeQuestion<Answer>): Promise<Heard<Answer>> {
  return hear(question, new AbortController().signal);
}

async function hear<Answer>(question: ClaudeQuestion<Answer>, cancelled: AbortSignal): Promise<Heard<Answer>> {
  let cost: Cost | null = null;
  const tooLong = AbortSignal.timeout(LONGEST_CALL_MS);
  try {
    const message = await send(question, AbortSignal.any([cancelled, tooLong]));
    cost = costOf(message, question.settings.model);
    return { outcome: "answered", answer: readAnswer(question, message), cost, endedAt: performance.now() };
  } catch (error) {
    const endedAt = performance.now();
    if (cancelled.aborted) {
      return { outcome: "cancelled", cost, endedAt };
    }
    return { outcome: tooLong.aborted ? "unreachable" : nameProblem(error), cost, endedAt };
  }
}

async function send<Answer>(
  { settings, system, format, content, mostTokens }: ClaudeQuestion<Answer>,
  signal: AbortSignal,
): Promise<BetaMessage> {
  const { model, effort } = settings;
  const hasFallback = !model.includes("haiku") && mostTokens === undefined;
  try {
    return await new Anthropic(WITHOUT_REPEATS_OR_LOG).beta.messages
      .stream(
        {
          model,
          max_tokens: mostTokens ?? MAX_REPLY_TOKENS,
          ...(hasFallback && { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }),
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          output_config: { effort, format: { type: format.type, schema: format.schema } },
          messages: [{ role: "user", content }],
        },
        { signal },
      )
      .finalMessage();
  } catch (error) {
    throw toClaudeError(error);
  }
}

function nameProblem(error: unknown): ClaudeProblem {
  if (!(error instanceof ClaudeError)) {
    reportProblem("A question to Claude failed", error);
    return "interrupted";
  }
  if (error.advice !== null) {
    reportProblem("Claude can't read plans", error);
  }
  if (isOurMistake(error)) {
    reportProblem("An answer couldn't be unpacked", error);
  }
  return error.problem;
}
