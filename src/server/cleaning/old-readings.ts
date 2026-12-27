import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { endEarly } from "../readings/cancel-reading.ts";
import type { TaskLog } from "../readings/task-log.ts";

export async function deleteOldReadings(userId: string, log: TaskLog): Promise<void> {
  const over = await findOver(userId);
  await Array.fromAsync(over, async (id) => endEarly({ userId, id }, log));
  await deleteQuestions(userId);
  await deleteAnswers(userId);
}

async function findOver(userId: string): Promise<string[]> {
  const { rows } = await sql<{ id: string }>`
    SELECT id FROM readings
    WHERE user_id = ${userId} AND ended_at IS NULL
      AND NOT EXISTS (
        SELECT FROM reading_tasks AS task
        WHERE task.user_id = readings.user_id AND task.reading_id = readings.id
          AND task.state IN ('waiting', 'preparing', 'prepared')
      )
      AND (asked_at <= clock_timestamp() - interval '30 days' OR (
        SELECT bool_and(in_fable) FROM reading_tasks AS task
        WHERE task.user_id = readings.user_id AND task.reading_id = readings.id
      ))
  `.execute(currentDatabase());
  return rows.map(({ id }) => id);
}

async function deleteQuestions(userId: string): Promise<void> {
  await sql`
    DELETE FROM questions
    WHERE user_id = ${userId} AND (lease_until IS NULL OR lease_until <= clock_timestamp())
      AND NOT EXISTS (SELECT FROM reading_tasks AS task WHERE task.question_id = questions.id)
  `.execute(currentDatabase());
}

async function deleteAnswers(userId: string): Promise<void> {
  await sql`
    DELETE FROM answers
    WHERE user_id = ${userId} AND asked_at <= clock_timestamp() - interval '30 days'
      AND NOT EXISTS (SELECT FROM reading_tasks AS task WHERE task.answer_id = answers.id)
      AND NOT EXISTS (SELECT FROM questions WHERE questions.id = answers.question_id)
  `.execute(currentDatabase());
}
