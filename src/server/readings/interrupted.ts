import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import type { QuestionKind } from "../reading-tables.ts";
import { endQuestion, endTasks } from "./end-question.ts";
import type { Ending } from "./end-question.ts";
import type { TaskLog } from "./task-log.ts";

type Interrupted = { id: string; kind: QuestionKind; firstAnswerId: string | null };

const INTERRUPTED: Ending = { state: "failed", problem: "interrupted" };

export async function endInterrupted(userId: string, log: TaskLog): Promise<void> {
  await endTasks(
    sql<boolean>`task.user_id = ${userId} AND task.state = 'preparing' AND task.lease_until <= clock_timestamp()`,
    INTERRUPTED,
    log,
  );
  const { rows } = await sql<Interrupted>`
    SELECT id, kind, first_answer_id AS "firstAnswerId" FROM questions
    WHERE user_id = ${userId} AND state = 'asking' AND lease_until <= clock_timestamp()
    ORDER BY id FOR UPDATE
  `.execute(currentDatabase());
  await Array.fromAsync(rows, async ({ id, kind, firstAnswerId }) =>
    endQuestion(
      { id, userId, kind },
      firstAnswerId === null ? INTERRUPTED : { state: "done", answerId: firstAnswerId },
      log,
    ),
  );
}

export async function findInterruptedPeople(): Promise<string[]> {
  const { rows } = await sql<{ userId: string }>`
    SELECT user_id AS "userId" FROM reading_tasks
    WHERE claim IS NOT NULL AND state = 'preparing' AND lease_until <= clock_timestamp()
    UNION
    SELECT user_id FROM questions WHERE claim IS NOT NULL AND state = 'asking' AND lease_until <= clock_timestamp()
  `.execute(currentDatabase());
  return rows.map(({ userId }) => userId);
}
