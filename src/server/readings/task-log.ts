import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { currentDatabase } from "../current-database.ts";

export type TaskLog = string[];
export type WhichTasks = RawBuilder<boolean>;

type TaskTimes = {
  waitingSince: Date;
  preparingSince: Date | null;
  preparedAt: Date | null;
  askingSince: Date | null;
  now: Date;
};
type MeasuredTask = TaskTimes & {
  readingId: string;
  position: number;
  questionId: string | null;
  dollars: number | null;
  withoutPrice: number;
};

const A_SECOND = 1000;

export async function noteTasks(which: WhichTasks, outcome: string, log: TaskLog): Promise<void> {
  const { rows } = await sql<MeasuredTask>`
    SELECT task.reading_id AS "readingId", task.position, task.question_id AS "questionId",
      task.waiting_since AS "waitingSince", task.preparing_since AS "preparingSince", task.prepared_at AS "preparedAt",
      question.asking_since AS "askingSince", clock_timestamp() AS now, calls.dollars, calls."withoutPrice"
    FROM reading_tasks AS task
    LEFT JOIN questions AS question ON question.id = task.question_id
    CROSS JOIN LATERAL (
      SELECT sum(dollars) AS dollars, count(*) FILTER (WHERE dollars IS NULL) AS "withoutPrice"
      FROM claude_calls WHERE question_id = task.question_id
    ) AS calls
    WHERE ${which}
    ORDER BY task.reading_id, task.position
  `.execute(currentDatabase());
  log.push(...rows.map((task) => `Task ${task.readingId}/${task.position} ${outcome}. ${describe(task)}`));
}

export function printLog(log: TaskLog): void {
  for (const line of log) {
    console.info(line);
  }
}

function describe(task: MeasuredTask): string {
  const { waited, prepared, asked } = addUpTimes(task);
  const price = task.questionId === null ? "nothing asked" : `question ${task.questionId} cost ${describePrice(task)}`;
  return `Waited ${inSeconds(waited)}, prepared for ${inSeconds(prepared)}, asked for ${inSeconds(asked)}, ${price}`;
}

function addUpTimes({ waitingSince, preparingSince, preparedAt, askingSince, now }: TaskTimes): {
  waited: number;
  prepared: number;
  asked: number;
} {
  const taken = preparingSince ?? askingSince ?? now;
  const ready = preparedAt ?? now;
  const asking = preparedAt === null || askingSince === null ? now : latest(askingSince, preparedAt);
  return {
    waited: between(waitingSince, taken) + (preparedAt === null ? 0 : between(preparedAt, asking)),
    prepared: between(taken, ready),
    asked: between(asking, now),
  };
}

function latest(first: Date, second: Date): Date {
  return first > second ? first : second;
}

function between(from: Date, to: Date): number {
  return Math.max(0, to.getTime() - from.getTime());
}

function inSeconds(milliseconds: number): string {
  return `${(milliseconds / A_SECOND).toFixed(1)} s`;
}

function describePrice({ dollars, withoutPrice }: MeasuredTask): string {
  const known = `$${(dollars ?? 0).toFixed(4)}`;
  return withoutPrice === 0 ? known : `${known} and ${withoutPrice} calls without a known price`;
}
