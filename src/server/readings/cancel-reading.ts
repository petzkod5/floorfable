import { sql } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import { currentDatabase } from "../current-database.ts";
import type { SignedInUser } from "../people.ts";
import { deleteUnusedUploads } from "../pictures.ts";
import { changeOwnReadings } from "./change-readings.ts";
import { noteTasks } from "./task-log.ts";
import type { TaskLog, WhichTasks } from "./task-log.ts";

type Address = { userId: string; id: string };

export async function cancelReading(user: SignedInUser, id: string): Promise<"cancelled" | "signed-out" | typeof BUSY> {
  const refusal = await changeOwnReadings(user, async (log) => {
    await endEarly({ userId: user.id, id }, log);
    return null;
  });
  return refusal ?? "cancelled";
}

export async function endEarly(reading: Address, log: TaskLog): Promise<void> {
  const isUnfinished = sql<boolean>`task.state IN ('waiting', 'preparing', 'prepared')`;
  await noteTasks(sql<boolean>`${isTaskOf(reading)} AND ${isUnfinished}`, { state: "cancelled" }, log);
  if (await endReading(reading)) {
    await dropTasks(reading);
  }
}

function isTaskOf({ userId, id }: Address): WhichTasks {
  return sql<boolean>`task.user_id = ${userId} AND task.reading_id = ${id}`;
}

export async function endReadingsFor(fable: Address, log: TaskLog): Promise<void> {
  const readings = await currentDatabase()
    .selectFrom("readings")
    .select("id")
    .where("user_id", "=", fable.userId)
    .where("fable_id", "=", fable.id)
    .execute();
  await Array.fromAsync(readings, async ({ id }) => endEarly({ userId: fable.userId, id }, log));
}

async function endReading({ userId, id }: Address): Promise<boolean> {
  const { rows } = await sql`
    INSERT INTO readings (user_id, id, ended_at) VALUES (${userId}, ${id}, clock_timestamp())
    ON CONFLICT (user_id, id) DO UPDATE
      SET kind = NULL, title = NULL, roof = NULL, fable_id = NULL, ended_at = clock_timestamp()
      WHERE readings.ended_at IS NULL
    RETURNING id
  `.execute(currentDatabase());
  return rows.length > 0;
}

async function dropTasks({ userId, id }: Address): Promise<void> {
  const database = currentDatabase();
  const pages = await database
    .selectFrom("task_pages")
    .select("upload_id")
    .where("user_id", "=", userId)
    .where("reading_id", "=", id)
    .execute();
  const { rows } = await sql<{ questionId: string | null }>`
    DELETE FROM reading_tasks AS task WHERE ${isTaskOf({ userId, id })} RETURNING task.question_id AS "questionId"
  `.execute(database);
  await cancelUnwanted(rows.flatMap(({ questionId }) => questionId ?? []));
  await deleteUnusedUploads(
    userId,
    pages.map(({ upload_id: uploadId }) => uploadId),
  );
}

async function cancelUnwanted(questionIds: string[]): Promise<void> {
  await sql`
    UPDATE questions SET state = 'cancelled'
    WHERE id = ANY(${questionIds}::uuid[]) AND state IN ('waiting', 'asking')
      AND NOT EXISTS (
        SELECT FROM reading_tasks AS task
        WHERE task.question_id = questions.id AND task.state IN ('waiting', 'preparing', 'prepared')
      )
  `.execute(currentDatabase());
}
