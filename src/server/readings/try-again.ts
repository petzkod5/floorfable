import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import { canBeBuilt } from "../../lib/plan/judge-reading.ts";
import { rawPlanSchema } from "../../lib/plan/schema.ts";
import { MAX_UNFINISHED } from "../../lib/readings.ts";
import type { FailedTry } from "../../lib/readings.ts";
import { currentDatabase } from "../current-database.ts";
import type { SignedInUser } from "../people.ts";
import { changeOwnReadings } from "./change-readings.ts";
import { endTasks } from "./end-question.ts";
import { countUnfinished } from "./start-reading.ts";
import type { TaskLog } from "./task-log.ts";

type Retry = { user: SignedInUser; readingId: string };
type FailedTask = FailedTry & { questionId: string | null };

export async function tryAgain(
  { user, readingId }: Retry,
  tries: FailedTry[],
): Promise<"tried" | "too-many" | "signed-out" | typeof BUSY> {
  return changeOwnReadings(user, async (log) => {
    const failed = await findFailed({ user, readingId }, tries);
    const outcomes = await Array.fromAsync(failed, async (task) => ({
      task,
      isAnswered: await takeLateAnswer({ user, readingId }, task, log),
    }));
    const unanswered = outcomes.filter(({ isAnswered }) => !isAnswered).map(({ task }) => task);
    if (unanswered.length === 0) {
      return "tried";
    }
    if (!(await hasRoomInLine({ user, readingId }))) {
      return "too-many";
    }
    await Promise.all(unanswered.map(async (task) => waitAnew({ user, readingId }, task)));
    return "tried";
  });
}

async function findFailed({ user, readingId }: Retry, tries: FailedTry[]): Promise<FailedTask[]> {
  const wanted = new Set(tries.map((one) => nameTry(one)));
  const { rows } = await sql<FailedTask>`
    SELECT position, try_number AS "tryNumber", question_id AS "questionId" FROM reading_tasks
    WHERE user_id = ${user.id} AND reading_id = ${readingId} AND kind <> 'search'
      AND state = 'failed' AND NOT in_fable AND problem <> 'unreadable-picture' AND num_nonnulls(picture_id, upload_id) > 0
    ORDER BY position
  `.execute(currentDatabase());
  return rows.filter((task) => wanted.has(nameTry(task)));
}

function nameTry({ position, tryNumber }: FailedTry): string {
  return `${position} ${tryNumber}`;
}

async function takeLateAnswer(retry: Retry, task: FailedTask, log: TaskLog): Promise<boolean> {
  const answerId = task.questionId === null ? null : await findLateAnswer(retry.user.id, task.questionId);
  if (answerId === null) {
    return false;
  }
  await endTasks(isTask(retry, task), { state: "done", answerId, whichAnswer: "late" }, log);
  return true;
}

async function findLateAnswer(userId: string, questionId: string): Promise<string | null> {
  const answers = await currentDatabase()
    .selectFrom("answers")
    .select(["id", "content"])
    .where("user_id", "=", userId)
    .where("question_id", "=", questionId)
    .orderBy("asked_at", "desc")
    .execute();
  const useful = answers.find(({ content }) => {
    const { data: plan } = rawPlanSchema.safeParse(content);
    return plan !== undefined && canBeBuilt(plan);
  });
  return useful?.id ?? null;
}

async function hasRoomInLine({ user, readingId }: Retry): Promise<boolean> {
  return (await countUnfinished(user.id, "home", readingId)) < MAX_UNFINISHED;
}

async function waitAnew(retry: Retry, task: FailedTask): Promise<void> {
  await sql`
    UPDATE reading_tasks AS task
    SET state = 'waiting', problem = NULL, question_id = NULL, answer_id = NULL, try_number = try_number + 1,
      session_id = ${retry.user.sessionId}, waiting_since = clock_timestamp(), preparing_since = NULL, prepared_at = NULL
    WHERE ${isTask(retry, task)}
  `.execute(currentDatabase());
}

function isTask({ user, readingId }: Retry, { position }: FailedTry): RawBuilder<boolean> {
  return sql<boolean>`task.user_id = ${user.id} AND task.reading_id = ${readingId} AND task.position = ${position}`;
}
