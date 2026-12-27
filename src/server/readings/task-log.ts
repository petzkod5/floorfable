import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import type { ReadingProblem } from "../../lib/readings.ts";
import { currentDatabase } from "../current-database.ts";
import type { QuestionKind } from "../reading-tables.ts";
import { recordUse } from "../usage/record-use.ts";
import type { Use, WhichAnswer } from "../usage/use.ts";

export type TaskLog = EndedTask[];
export type WhichTasks = RawBuilder<boolean>;

type TaskTimes = {
  waitingSince: Date;
  preparingSince: Date | null;
  preparedAt: Date | null;
  askingSince: Date | null;
  now: Date;
};
type MeasuredTask = TaskTimes & {
  userId: string;
  fableId: string | null;
  readingId: string;
  position: number;
  kind: QuestionKind;
  neededSecondLook: boolean;
  questionId: string | null;
  dollars: number | null;
  withoutPrice: number;
};
type TaskEnd = { state: "done" | "failed" | "cancelled"; problem?: ReadingProblem; whichAnswer?: WhichAnswer };
type EndedTask = MeasuredTask & { end: TaskEnd };

const A_SECOND = 1000;

export async function noteTasks(which: WhichTasks, end: TaskEnd, log: TaskLog): Promise<void> {
  const { rows } = await sql<MeasuredTask>`
    SELECT task.user_id AS "userId", reading.fable_id AS "fableId", task.reading_id AS "readingId", task.position, task.kind,
      task.question_id AS "questionId", coalesce(question.kind = 'floor' AND question.look = 2, false) AS "neededSecondLook",
      task.waiting_since AS "waitingSince", task.preparing_since AS "preparingSince", task.prepared_at AS "preparedAt",
      question.asking_since AS "askingSince", clock_timestamp() AS now, calls.dollars, calls."withoutPrice"
    FROM reading_tasks AS task
    JOIN readings AS reading ON reading.user_id = task.user_id AND reading.id = task.reading_id
    LEFT JOIN questions AS question ON question.id = task.question_id
    CROSS JOIN LATERAL (
      SELECT sum(dollars) AS dollars, count(*) FILTER (WHERE dollars IS NULL) AS "withoutPrice"
      FROM claude_calls WHERE question_id = task.question_id
    ) AS calls
    WHERE ${which}
    ORDER BY task.reading_id, task.position
  `.execute(currentDatabase());
  log.push(...rows.map((task) => ({ ...task, end })));
}

export function printLog(log: TaskLog): void {
  for (const { end, ...task } of log) {
    const outcome = end.state === "failed" ? `failed: ${end.problem}` : end.state;
    console.info(`Task ${task.readingId}/${task.position} ${outcome}. ${describe(task)}`);
  }
}

export function recordEnded(log: TaskLog): void {
  recordUse(
    ...log.map((task) => ({ userId: task.userId, fableId: task.fableId, at: task.now, what: describeEnd(task) })),
  );
}

function describeEnd({ end, readingId, position, kind, neededSecondLook, ...times }: EndedTask): Use {
  const { state: result, problem = null, whichAnswer = null } = end;
  const { waited, prepared, asked } = addUpTimes(times);
  const isTimeOfReading = whichAnswer !== "late" && problem !== "interrupted";
  const seconds = { waited: roundSeconds(waited), prepared: roundSeconds(prepared), asked: roundSeconds(asked) };
  return {
    name: "reading-ended",
    reading: readingId,
    position,
    kind,
    result,
    problem,
    whichAnswer,
    neededSecondLook,
    seconds: isTimeOfReading ? seconds : null,
  };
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

function roundSeconds(milliseconds: number): number {
  return Number((milliseconds / A_SECOND).toFixed(1));
}

function describePrice({ dollars, withoutPrice }: MeasuredTask): string {
  const known = `$${(dollars ?? 0).toFixed(4)}`;
  return withoutPrice === 0 ? known : `${known} and ${withoutPrice} calls without a known price`;
}
