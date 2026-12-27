import { sql } from "kysely";

import { currentDatabase, leaveTransaction } from "../current-database.ts";
import { NEW_LEASE } from "../worker/claims.ts";
import type { Cost } from "./claude-cost.ts";
import type { ClaudeProblem } from "./claude-error.ts";
import type { Settings } from "./claude.ts";

export type Feature = "plan-search" | "plan-reading" | "second-look" | "read-again" | "design";
export type Outcome = "answered" | "cancelled" | ClaudeProblem;
export type Purpose = { feature: Feature; userId: string; jobId: string; claim: string };
export type Recorded = typeof RECORDED;
export type RecordCall = () => Promise<Recorded>;
export type Admit<Refusal> = (record: RecordCall) => Promise<Recorded | Refusal>;

type NewCall = Purpose & Settings & { id: string };
type EndedCall = { id: string; outcome: Outcome; cost: Cost | null; endedAt: number };

const RECORDED = Symbol("recorded");
const LEAVE_LASTS_MS = 30_000;

export async function getLeave<Refusal>(call: NewCall, admit: Admit<Refusal>): Promise<{ refusal: Refusal } | null> {
  const askedAt = performance.now();
  const admission = await admit(async () => recordCall(call));
  if (admission !== RECORDED) {
    await forgetCall(call);
    return { refusal: admission };
  }
  if (!(await leaveTransaction(async () => isRecorded(call)))) {
    throw new Error("The record of a call to Claude wasn't saved, so nothing is sent.");
  }
  if (performance.now() - askedAt > LEAVE_LASTS_MS) {
    throw new Error("The leave to ask Claude came too late to be used.");
  }
  return null;
}

export async function completeCall({ id, outcome, cost, endedAt }: EndedCall): Promise<void> {
  const sinceThen = performance.now() - endedAt;
  await currentDatabase()
    .updateTable("claude_calls")
    .set({
      claim: null,
      lease_until: null,
      ended_at: sql<Date>`clock_timestamp() - ${sinceThen} * interval '1 millisecond'`,
      outcome,
      ...(cost && {
        answered_by: cost.model,
        input_tokens: cost.inputTokens,
        cached_tokens: cost.cachedTokens,
        output_tokens: cost.outputTokens,
        dollars: cost.dollars,
      }),
    })
    .where("id", "=", id)
    .execute();
}

async function recordCall(call: NewCall): Promise<Recorded> {
  const { id, userId, jobId, feature, model, effort, claim } = call;
  await forgetCall(call);
  await currentDatabase()
    .insertInto("claude_calls")
    .values({ id, user_id: userId, question_id: jobId, feature, model, effort, claim, lease_until: NEW_LEASE })
    .execute();
  return RECORDED;
}

async function forgetCall({ id }: NewCall): Promise<void> {
  await currentDatabase().deleteFrom("claude_calls").where("id", "=", id).execute();
}

async function isRecorded({ id }: NewCall): Promise<boolean> {
  const call = await currentDatabase().selectFrom("claude_calls").select("id").where("id", "=", id).executeTakeFirst();
  return call !== undefined;
}
