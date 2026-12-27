import { sql } from "kysely";

import type { ReadingState, TaskState } from "../../lib/readings.ts";
import { currentDatabase } from "../current-database.ts";
import type { ReadingTables } from "../reading-tables.ts";
import { noteInterrupted } from "./change-readings.ts";

type Reading = { userId: string; id: string };
type States = {
  position: number;
  state: ReadingTables["reading_tasks"]["state"]["__select__"];
  problem: TaskState["problem"];
  isAsking: boolean;
};

export async function readState(reading: Reading): Promise<ReadingState | "ended" | null> {
  await noteInterrupted((userId) => userId === reading.userId);
  const known = await currentDatabase()
    .selectFrom("readings")
    .select("ended_at")
    .where("user_id", "=", reading.userId)
    .where("id", "=", reading.id)
    .executeTakeFirst();
  if (!known) {
    return null;
  }
  if (known.ended_at !== null) {
    return "ended";
  }
  const tasks = await readTasks(reading);
  const isWaiting = tasks.some(({ state }) => state === "waiting");
  return { tasks, homesAhead: isWaiting ? await countHomesAhead(reading) : 0, isPaused: await areReadingsPaused() };
}

async function readTasks({ userId, id }: Reading): Promise<TaskState[]> {
  const { rows } = await sql<States>`
    SELECT task.position, task.state, task.problem, coalesce(question.state = 'asking', false) AS "isAsking"
    FROM reading_tasks AS task LEFT JOIN questions AS question ON question.id = task.question_id
    WHERE task.user_id = ${userId} AND task.reading_id = ${id}
    ORDER BY task.position
  `.execute(currentDatabase());
  return rows.map(({ position, state, problem, isAsking }) => ({
    position,
    state: shownState(state, isAsking),
    problem,
  }));
}

export function shownState(state: States["state"], isAsking: boolean): TaskState["state"] {
  if (state === "waiting") {
    return isAsking ? "preparing" : "waiting";
  }
  if (state === "prepared") {
    return isAsking ? "reading" : "waiting";
  }
  return state;
}

export async function countHomesAhead({ userId, id }: Reading): Promise<number> {
  const { rows } = await sql<{ count: number }>`
    SELECT count(*) AS count
    FROM readings AS mine
    JOIN readings AS other ON (other.asked_at, other.id) < (mine.asked_at, mine.id)
    WHERE mine.user_id = ${userId} AND mine.id = ${id} AND mine.kind = 'home' AND other.kind = 'home'
      AND EXISTS (
        SELECT FROM reading_tasks AS task
        WHERE task.user_id = other.user_id AND task.reading_id = other.id
          AND task.state IN ('waiting', 'preparing', 'prepared')
      )
  `.execute(currentDatabase());
  return rows[0]?.count ?? 0;
}

export async function areReadingsPaused(): Promise<boolean> {
  const { rows } = await sql<{ isPaused: boolean }>`
    SELECT at < clock_timestamp() - interval '1 minute' AS "isPaused" FROM worker_seen
  `.execute(currentDatabase());
  return rows[0]?.isPaused ?? true;
}
