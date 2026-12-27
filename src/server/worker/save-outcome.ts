import { randomUUID } from "node:crypto";

import { sql } from "kysely";
import type { Updateable } from "kysely";

import { pickBetter } from "../../lib/plan/judge-reading.ts";
import { rawPlanSchema } from "../../lib/plan/schema.ts";
import type { Cost } from "../claude-cost.ts";
import { currentDatabase } from "../current-database.ts";
import type { ClaudeCallsTable } from "../reading-tables.ts";
import { changeReadingsOf } from "../readings/change-readings.ts";
import { endQuestion } from "../readings/end-question.ts";
import type { Ending } from "../readings/end-question.ts";
import type { Heard } from "./ask-claude.ts";
import { fallBackOn, holdQuestion } from "./hold-question.ts";
import { judge } from "./judge.ts";
import type { Content } from "./judge.ts";
import type { TakenQuestion } from "./take-question.ts";

type Call = { id: string; key: string };
type Answer = { id: string; content: Content };

export async function saveOutcome(question: TakenQuestion, call: Call, heard: Heard): Promise<"look-again" | "over"> {
  const next = await changeReadingsOf(question.userId, async (log) => {
    await completeCall(call, heard.cost);
    const answer = "content" in heard ? await addAnswer(question, call, heard.content) : null;
    const held = await holdQuestion(question);
    if (!held) {
      return "over";
    }
    if (answer && question.look === 1 && judge(answer.content).needsSecondLook) {
      await noteFirstAnswer(question, answer);
      return "look-again";
    }
    const ending = answer
      ? await chooseAnswer(answer, held.firstAnswerId)
      : fallBackOn(held.firstAnswerId, "problem" in heard ? heard.problem : "interrupted");
    await endQuestion(question, ending, log);
    return "over";
  });
  if (next === "no-account") {
    await completeCall(call, heard.cost);
    return "over";
  }
  return next;
}

export async function completeCall({ id }: Pick<Call, "id">, cost: Cost | null): Promise<void> {
  await currentDatabase()
    .updateTable("claude_calls")
    .set({ claim: null, lease_until: null, ...(cost && toColumns(cost)) })
    .where("id", "=", id)
    .execute();
}

function toColumns({ model, inputTokens, cachedTokens, outputTokens, dollars }: Cost): Updateable<ClaudeCallsTable> {
  return { model, input_tokens: inputTokens, cached_tokens: cachedTokens, output_tokens: outputTokens, dollars };
}

async function addAnswer({ id, userId }: TakenQuestion, { id: callId, key }: Call, content: Content): Promise<Answer> {
  const answer = { id: randomUUID(), content };
  const { isReusable } = judge(content);
  await sql`
    INSERT INTO answers (id, user_id, question_id, key, content, asked_at, is_reusable)
    SELECT ${answer.id}, ${userId}, ${id}, ${key}, ${JSON.stringify(content)}, asked_at, ${isReusable}
    FROM claude_calls WHERE id = ${callId}
  `.execute(currentDatabase());
  return answer;
}

async function noteFirstAnswer({ id }: TakenQuestion, { id: answerId, content }: Answer): Promise<void> {
  await currentDatabase()
    .updateTable("questions")
    .set({ look: 2, first_answer_id: judge(content).isUsable ? answerId : null })
    .where("id", "=", id)
    .execute();
}

async function chooseAnswer({ id, content }: Answer, firstAnswerId: string | null): Promise<Ending> {
  if (firstAnswerId !== null && !("floors" in content)) {
    const first = await currentDatabase()
      .selectFrom("answers")
      .select("content")
      .where("id", "=", firstAnswerId)
      .executeTakeFirstOrThrow();
    const isBetter = pickBetter(content, rawPlanSchema.parse(first.content)) === content;
    return { state: "done", answerId: isBetter ? id : firstAnswerId };
  }
  return judge(content).isUsable
    ? { state: "done", answerId: id }
    : { state: "failed", problem: "unusable-plan", answerId: id };
}
