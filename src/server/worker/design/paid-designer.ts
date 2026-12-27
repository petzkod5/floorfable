import { randomUUID } from "node:crypto";

import type { DesignProblem, DesignStep } from "../../../lib/design/design.ts";
import type { ReadingProblem } from "../../../lib/readings.ts";
import { affordableTokens, worstCostOf } from "../../claude-cost.ts";
import { MAX_REPLY_TOKENS } from "../../claude.ts";
import type { ClaudeQuestion } from "../../claude.ts";
import { currentDatabase } from "../../current-database.ts";
import { changeDesignsOf } from "../../designs/change-designs.ts";
import { findSessionsLetIn } from "../../people.ts";
import { hearClaude } from "../ask-claude.ts";
import { keepTrying } from "../ask-question.ts";
import { completeCall } from "../save-outcome.ts";
import { DesignStoppedError } from "./design-stopped-error.ts";
import { DESIGNER } from "./designer.ts";
import type { Designer } from "./designer.ts";
import { holdDesign, noteStep, readOrder } from "./hold-design.ts";
import type { TakenDesign } from "./take-design.ts";

export type Bill = { calls: number; dollars: number; withoutPrice: number };
type Admission = { callId: string } | { problem: DesignProblem };

const FEWEST_TOKENS = 2000;
const UNSEEN_BYTES = 4000;

export function paidDesigner(taken: TakenDesign, bill: Bill, most: number, cancelled: AbortSignal): Designer {
  let spent = 0;

  async function ask<Answer>(step: DesignStep, question: ClaudeQuestion<Answer>): Promise<Answer> {
    const { model } = question.settings;
    const inputBytes = bytesOf(question);
    const mostTokens = Math.min(MAX_REPLY_TOKENS, affordableTokens(model, inputBytes, most - spent));
    if (mostTokens < FEWEST_TOKENS) {
      throw new DesignStoppedError("price-limit");
    }
    const callId = await admit(taken, step, model);
    const heard = await hearClaude({ ...question, mostTokens }, (answer) => answer, cancelled);
    const { cost } = heard;
    spent += cost?.dollars ?? worstCostOf(model, inputBytes, mostTokens);
    Object.assign(bill, {
      calls: bill.calls + 1,
      dollars: bill.dollars + (cost?.dollars ?? 0),
      withoutPrice: bill.withoutPrice + (cost ? 0 : 1),
    });
    await keepTrying(async () => completeCall({ id: callId }, cost));
    if ("problem" in heard) {
      throw new DesignStoppedError(nameProblem(heard.problem, mostTokens));
    }
    return heard.content;
  }

  return { settings: DESIGNER, ask, note: async (step) => noteStep(taken, step) };
}

async function admit(taken: TakenDesign, step: DesignStep, model: string): Promise<string> {
  const { userId, id, sessionId } = taken;
  const admission = await changeDesignsOf(userId, async (): Promise<Admission> => {
    const problem = await problemWith(taken, await findSessionsLetIn(userId, [sessionId]));
    if (problem) {
      return { problem };
    }
    await noteStep(taken, step);
    const call = { id: randomUUID(), user_id: userId, question_id: id, model };
    await currentDatabase().insertInto("claude_calls").values(call).execute();
    return { callId: call.id };
  });
  if (admission === "no-account" || "problem" in admission) {
    throw new DesignStoppedError(admission === "no-account" ? "interrupted" : admission.problem);
  }
  return admission.callId;
}

async function problemWith(taken: TakenDesign, signedIn: string[]): Promise<DesignProblem | null> {
  if (!(await holdDesign(taken))) {
    return "interrupted";
  }
  if (signedIn.length === 0) {
    return "signed-out";
  }
  return (await readOrder(taken)) ? null : "fable-gone";
}

function nameProblem(problem: ReadingProblem, mostTokens: number): DesignProblem {
  if (problem === "too-detailed" && mostTokens < MAX_REPLY_TOKENS) {
    return "price-limit";
  }
  return problem === "unusable-plan" || problem === "unreadable-picture" ? "bad-answer" : problem;
}

function bytesOf<Answer>({ system, content, format }: ClaudeQuestion<Answer>): number {
  return Buffer.byteLength(JSON.stringify([system, content, format.schema])) + UNSEEN_BYTES;
}
