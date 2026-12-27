import { randomUUID } from "node:crypto";

import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { currentDatabase, transact } from "../current-database.ts";
import { requireDiskSpace } from "../disk-space.ts";
import { holdTaking } from "../locks.ts";
import type { Look, QuestionKind } from "../reading-tables.ts";
import { NEW_LEASE } from "./claims.ts";

export type TakenQuestion = {
  claim: string;
  id: string;
  userId: string;
  kind: QuestionKind;
  look: Look;
  pages: number;
};
type Limits = { callsAtOnce: number; mostPages: number };

const NO_OTHER_SEARCH = sql<boolean>`NOT EXISTS (
  SELECT FROM questions AS other
  WHERE other.claim IS NOT NULL AND other.user_id = question.user_id AND other.kind = 'search'
    AND other.lease_until > clock_timestamp()
)`;

const NO_OLDER_HOME = sql<boolean>`NOT EXISTS (
  SELECT FROM reading_tasks AS task
  JOIN readings AS reading ON reading.user_id = task.user_id AND reading.id = task.reading_id
  WHERE task.user_id = question.user_id AND task.kind <> 'search'
    AND task.state IN ('waiting', 'preparing', 'prepared')
    AND (reading.asked_at, reading.id) < (first.asked_at, first.id)
)`;

const NO_CALL_FOR_ANOTHER_HOME = sql<boolean>`NOT EXISTS (
  SELECT FROM questions AS other
  WHERE other.claim IS NOT NULL AND other.user_id = question.user_id AND other.kind <> 'search'
    AND other.lease_until > clock_timestamp()
    AND NOT EXISTS (
      SELECT FROM reading_tasks AS task WHERE task.question_id = other.id AND task.reading_id = first.id
    )
)`;

const PLACES_TAKEN = sql<number>`(
  SELECT count(*) FROM (
    SELECT claim FROM questions WHERE claim IS NOT NULL AND lease_until > clock_timestamp()
    UNION
    SELECT claim FROM claude_calls WHERE claim IS NOT NULL AND lease_until > clock_timestamp()
  ) AS claims
)`;

export async function takeQuestion(limits: Limits): Promise<TakenQuestion | null> {
  const claim = randomUUID();
  const { rows } = await transact(async () => {
    await holdTaking("questions");
    const taken = await sql<TakenQuestion>`
      UPDATE questions
      SET state = 'asking', claim = ${claim}, lease_until = ${NEW_LEASE},
        asking_since = coalesce(asking_since, clock_timestamp())
      WHERE id = (${nextQuestion(limits)})
      RETURNING claim, id, user_id AS "userId", kind, look, ${pagesOf("questions")} AS pages
    `.execute(currentDatabase());
    if (taken.rows.length > 0) {
      await requireDiskSpace();
    }
    return taken;
  });
  return rows[0] ?? null;
}

function pagesOf(alias: string): RawBuilder<number> {
  return sql<number>`(
    SELECT count(*) FROM task_pages JOIN reading_tasks USING (user_id, reading_id, position)
    WHERE question_id = ${sql.ref(`${alias}.id`)}
  )`;
}

function nextQuestion({ callsAtOnce, mostPages }: Limits): RawBuilder<unknown> {
  return sql`
    SELECT question.id
    FROM questions AS question
    CROSS JOIN LATERAL (
      SELECT reading.asked_at, reading.id, task.position
      FROM reading_tasks AS task
      JOIN readings AS reading ON reading.user_id = task.user_id AND reading.id = task.reading_id
      WHERE task.question_id = question.id AND task.state IN ('waiting', 'preparing', 'prepared')
      ORDER BY reading.asked_at, reading.id, task.position
      LIMIT 1
    ) AS first
    WHERE question.state = 'waiting'
      AND ${PLACES_TAKEN} < ${callsAtOnce}
      AND ${pagesOf("question")} <= ${mostPages}
      AND CASE question.kind WHEN 'search' THEN ${NO_OTHER_SEARCH} ELSE ${NO_OLDER_HOME} AND ${NO_CALL_FOR_ANOTHER_HOME} END
    ORDER BY question.kind = 'search' DESC, first.asked_at, first.id, first.position
    LIMIT 1 FOR UPDATE OF question SKIP LOCKED
  `;
}
