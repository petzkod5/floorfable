import { sql } from "kysely";

import type { ReadingProblem } from "../../lib/readings.ts";
import { currentDatabase } from "../current-database.ts";
import { changeReadingsOf } from "../readings/change-readings.ts";
import { endQuestion } from "../readings/end-question.ts";
import type { Ending } from "../readings/end-question.ts";
import { isHeld, NEW_LEASE } from "./claims.ts";
import type { TakenQuestion } from "./take-question.ts";

type HeldQuestion = { firstAnswerId: string | null };

export async function holdQuestion({ claim }: TakenQuestion): Promise<HeldQuestion | null> {
  const { rows } = await sql<HeldQuestion>`
    UPDATE questions AS question SET lease_until = ${NEW_LEASE}
    WHERE question.state = 'asking' AND ${isHeld("question", claim)}
    RETURNING first_answer_id AS "firstAnswerId"
  `.execute(currentDatabase());
  return rows[0] ?? null;
}

export function fallBackOn(firstAnswerId: string | null, problem: ReadingProblem): Ending {
  return firstAnswerId === null
    ? { state: "failed", problem }
    : { state: "done", answerId: firstAnswerId, whichAnswer: "first", problem };
}

export async function failQuestion(question: TakenQuestion, problem: ReadingProblem): Promise<void> {
  await changeReadingsOf(question.userId, async (log) => {
    const held = await holdQuestion(question);
    if (held) {
      await endQuestion(question, fallBackOn(held.firstAnswerId, problem), log);
    }
  });
}

export async function handOver({ claim }: TakenQuestion): Promise<void> {
  await sql`
    UPDATE questions AS question SET state = 'waiting', claim = NULL, lease_until = NULL
    WHERE question.state = 'asking' AND ${isHeld("question", claim)}
  `.execute(currentDatabase());
}
