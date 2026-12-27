import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { currentDatabase } from "../current-database.ts";
import type { QuestionKind } from "../reading-tables.ts";
import type { EndedReading, UsageEvent } from "../usage/events.ts";
import { recordUsage } from "../usage/record-usage.ts";
import { problemOf } from "./ending.ts";
import type { Ending } from "./ending.ts";

export type TaskLog = { lines: string[]; events: UsageEvent[] };
export type WhichTasks = RawBuilder<boolean>;

type TaskTimes = {
  waitingSince: Date;
  preparingSince: Date | null;
  preparedAt: Date | null;
  askingSince: Date | null;
  now: Date;
};
type TimeSpent = { waited: number; prepared: number; asked: number };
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

const A_SECOND = 1000;

export function newLog(): TaskLog {
  return { lines: [], events: [] };
}

export async function noteTasks(which: WhichTasks, ending: Ending | "cancelled", log: TaskLog): Promise<void> {
  const { rows } = await sql<MeasuredTask>`
    SELECT task.user_id AS "userId", reading.fable_id AS "fableId", task.reading_id AS "readingId", task.position,
      task.kind, coalesce(question.kind = 'floor' AND question.look = 2, false) AS "neededSecondLook",
      task.question_id AS "questionId",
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
  const outcome = nameOutcome(ending);
  log.lines.push(...rows.map((task) => `Task ${task.readingId}/${task.position} ${outcome}. ${describe(task)}`));
  log.events.push(...rows.map((task) => toEvent(task, ending)));
}

export function publishLog({ lines, events }: TaskLog): void {
  for (const line of lines) {
    console.info(line);
  }
  recordUsage(events);
}

function nameOutcome(ending: Ending | "cancelled"): string {
  if (ending === "cancelled") {
    return ending;
  }
  const problem = problemOf(ending);
  return problem === null ? ending.state : `${ending.state}: ${problem}`;
}

function toEvent(task: MeasuredTask, ending: Ending | "cancelled"): UsageEvent {
  const { userId, fableId, readingId: reading, position, kind, neededSecondLook, now: at } = task;
  const result = toResult(ending);
  const seconds = result.answer === "late" ? null : toSeconds(addUpTimes(task));
  const details = { reading, position, kind, ...result, neededSecondLook, seconds };
  return { name: "reading-ended", at, userId, fableId, details };
}

function toResult(ending: Ending | "cancelled"): Pick<EndedReading, "result" | "reason" | "answer"> {
  if (ending === "cancelled") {
    return { result: ending, reason: null, answer: null };
  }
  if (ending.state === "failed") {
    return { result: ending.state, reason: ending.problem, answer: null };
  }
  return { result: ending.state, reason: ending.answer === "first" ? ending.insteadOf : null, answer: ending.answer };
}

function toSeconds({ waited, prepared, asked }: TimeSpent): TimeSpent {
  return { waited: waited / A_SECOND, prepared: prepared / A_SECOND, asked: asked / A_SECOND };
}

function describe(task: MeasuredTask): string {
  const { waited, prepared, asked } = addUpTimes(task);
  const price = task.questionId === null ? "nothing asked" : `question ${task.questionId} cost ${describePrice(task)}`;
  return `Waited ${inSeconds(waited)}, prepared for ${inSeconds(prepared)}, asked for ${inSeconds(asked)}, ${price}`;
}

function addUpTimes({ waitingSince, preparingSince, preparedAt, askingSince, now }: TaskTimes): TimeSpent {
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
