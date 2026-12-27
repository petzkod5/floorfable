import type { DesignProblem, DesignStep } from "../../../lib/design/design.ts";
import { askClaude } from "../../ai/ask-claude.ts";
import { completeCall } from "../../ai/calls.ts";
import type { Outcome, Purpose, RecordCall, Recorded } from "../../ai/calls.ts";
import { affordableTokens, worstCostOf } from "../../ai/claude-cost.ts";
import { MAX_REPLY_TOKENS } from "../../ai/claude.ts";
import type { ClaudeQuestion } from "../../ai/claude.ts";
import { changeDesignsOf } from "../../designs/change-designs.ts";
import { findSessionsLetIn } from "../../people.ts";
import { keepTrying, TO_SAVE } from "../keep-trying.ts";
import { DesignStoppedError } from "./design-stopped-error.ts";
import { DESIGNER } from "./designer.ts";
import type { Designer } from "./designer.ts";
import { holdDesign, noteStep, readOrder } from "./hold-design.ts";
import type { TakenDesign } from "./take-design.ts";

export type Bill = { calls: number; dollars: number; withoutPrice: number };

const FEWEST_TOKENS = 2000;
const UNSEEN_BYTES = 4000;

export function paidDesigner(taken: TakenDesign, bill: Bill, most: number, cancelled: AbortSignal): Designer {
  const { claim, id: jobId, userId } = taken;
  const purpose: Purpose = { feature: "design", userId, jobId, claim };
  let spent = 0;

  async function ask<Answer>(step: DesignStep, question: ClaudeQuestion<Answer>): Promise<Answer> {
    const { model } = question.settings;
    const inputBytes = bytesOf(question);
    const mostTokens = Math.min(MAX_REPLY_TOKENS, affordableTokens(model, inputBytes, most - spent));
    if (mostTokens < FEWEST_TOKENS) {
      throw new DesignStoppedError("price-limit");
    }
    const heard = await askClaude(
      { ...question, mostTokens },
      purpose,
      async (record) => admit(taken, step, record),
      cancelled,
    );
    if ("refusal" in heard) {
      throw new DesignStoppedError(heard.refusal === "no-account" ? "interrupted" : heard.refusal);
    }
    const { cost } = heard;
    spent += cost?.dollars ?? worstCostOf(model, inputBytes, mostTokens);
    Object.assign(bill, {
      calls: bill.calls + 1,
      dollars: bill.dollars + (cost?.dollars ?? 0),
      withoutPrice: bill.withoutPrice + (cost ? 0 : 1),
    });
    await keepTrying(async () => completeCall(heard), TO_SAVE);
    if (heard.outcome !== "answered") {
      throw new DesignStoppedError(nameProblem(heard.outcome, mostTokens));
    }
    return heard.answer;
  }

  return { settings: DESIGNER, ask, note: async (step) => noteStep(taken, step) };
}

async function admit(
  taken: TakenDesign,
  step: DesignStep,
  record: RecordCall,
): Promise<Recorded | DesignProblem | "no-account"> {
  const { userId, sessionId } = taken;
  return changeDesignsOf(userId, async () => {
    const problem = await problemWith(taken, await findSessionsLetIn(userId, [sessionId]));
    if (problem) {
      return problem;
    }
    await noteStep(taken, step);
    return record();
  });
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

function nameProblem(outcome: Exclude<Outcome, "answered">, mostTokens: number): DesignProblem {
  if (outcome === "too-detailed" && mostTokens < MAX_REPLY_TOKENS) {
    return "price-limit";
  }
  return outcome === "cancelled" ? "interrupted" : outcome;
}

function bytesOf<Answer>({ system, content, format }: ClaudeQuestion<Answer>): number {
  return Buffer.byteLength(JSON.stringify([system, content, format.schema])) + UNSEEN_BYTES;
}
