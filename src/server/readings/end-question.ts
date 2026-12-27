import { sql } from "kysely";

import type { ReadingProblem } from "../../lib/readings.ts";
import { currentDatabase } from "../current-database.ts";
import { deleteUnusedUploads } from "../pictures.ts";
import type { QuestionKind } from "../reading-tables.ts";
import type { WhichAnswer } from "../usage/use.ts";
import { noteTasks } from "./task-log.ts";
import type { TaskLog, WhichTasks } from "./task-log.ts";

export type OpenQuestion = { id: string; userId: string; kind: QuestionKind };
export type Ending =
  | { state: "done"; answerId: string; whichAnswer: Exclude<WhichAnswer, "first"> }
  | { state: "done"; answerId: string; whichAnswer: "first"; problem: ReadingProblem }
  | { state: "failed"; problem: ReadingProblem; answerId?: string | null };

const UNFINISHED = sql<boolean>`task.state IN ('waiting', 'preparing', 'prepared')`;

export function waitingFor({ id, userId }: OpenQuestion): WhichTasks {
  return sql<boolean>`task.user_id = ${userId} AND task.question_id = ${id} AND ${UNFINISHED}`;
}

export async function endQuestion(question: OpenQuestion, ending: Ending, log: TaskLog): Promise<void> {
  await endTasks(waitingFor(question), ending, log);
  await currentDatabase()
    .updateTable("questions")
    .set({ state: ending.state, problem: problemOf(ending), claim: null, lease_until: null })
    .where("id", "=", question.id)
    .execute();
  if (question.kind === "search") {
    await deletePages(question);
  }
}

export async function endTasks(which: WhichTasks, ending: Ending, log: TaskLog): Promise<void> {
  const problem = problemOf(ending);
  await noteTasks(which, ending, log);
  await sql`
    UPDATE reading_tasks AS task
    SET state = ${ending.state}, problem = ${problem}, answer_id = ${ending.answerId ?? null},
      claim = NULL, lease_until = NULL
    WHERE ${which}
  `.execute(currentDatabase());
}

function problemOf(ending: Ending): ReadingProblem | null {
  return ending.state === "failed" ? ending.problem : null;
}

async function deletePages({ id, userId }: OpenQuestion): Promise<void> {
  const { rows } = await sql<{ uploadId: string }>`
    DELETE FROM task_pages AS page USING reading_tasks AS task
    WHERE task.question_id = ${id} AND task.user_id = page.user_id AND task.reading_id = page.reading_id
      AND task.position = page.position
    RETURNING page.upload_id AS "uploadId"
  `.execute(currentDatabase());
  await deleteUnusedUploads(
    userId,
    rows.map(({ uploadId }) => uploadId),
  );
}
