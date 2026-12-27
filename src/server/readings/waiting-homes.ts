import { sql } from "kysely";

import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import type { ReadingProblem, WaitingFloor, WaitingHome } from "../../lib/readings.ts";
import { currentDatabase } from "../current-database.ts";
import { areReadingsPaused } from "./are-readings-paused.ts";
import { noteInterrupted } from "./change-readings.ts";
import { countHomesAhead, shownState } from "./reading-state.ts";

type Home = Pick<WaitingHome, "id" | "title" | "roof" | "fable">;
type Floor = Omit<WaitingFloor, "state" | "problem"> & {
  readingId: string;
  kind: "floor" | "again";
  state: Parameters<typeof shownState>[0];
  problem: ReadingProblem | null;
  isAsking: boolean;
};

export async function findWaitingHomes(userId: string): Promise<WaitingHome[]> {
  await noteInterrupted((one) => one === userId);
  const homes = await readHomes(userId);
  if (homes.length === 0) {
    return [];
  }
  const [floors, isPaused] = await Promise.all([readFloors(userId), areReadingsPaused()]);
  return Promise.all(
    homes.map(async (home) => {
      const own = floors.filter(({ readingId }) => readingId === home.id);
      const isWaiting = own.some(({ state }) => state === "waiting");
      const homesAhead = isWaiting ? await countHomesAhead({ userId, id: home.id }) : 0;
      const again = own.some(({ kind }) => kind === "again");
      return { ...home, again, tasks: own.map((floor) => describeFloor(floor)), homesAhead, isPaused };
    }),
  );
}

async function readHomes(userId: string): Promise<Home[]> {
  const { rows } = await sql<Home & { roof: RoofPlan | null }>`
    SELECT reading.id, reading.title, reading.roof, coalesce(reading.fable_id, reading.id) AS fable
    FROM readings AS reading
    WHERE reading.user_id = ${userId} AND reading.kind = 'home'
      AND EXISTS (
        SELECT FROM reading_tasks AS task
        WHERE task.user_id = reading.user_id AND task.reading_id = reading.id AND NOT task.in_fable
      )
    ORDER BY reading.asked_at DESC, reading.id
  `.execute(currentDatabase());
  return rows;
}

async function readFloors(userId: string): Promise<Floor[]> {
  const { rows } = await sql<Floor>`
    SELECT task.reading_id AS "readingId", task.position, task.kind, task.name, task.storey, task.state, task.problem,
      task.try_number AS "tryNumber", task.in_fable AS "isInFable",
      coalesce(question.state = 'asking', false) AS "isAsking",
      task.state = 'failed' AND task.problem <> 'unreadable-picture'
        AND num_nonnulls(task.picture_id, task.upload_id) > 0
        AND NOT EXISTS (SELECT FROM pictures WHERE id = task.picture_id AND is_lost) AS "canTryAgain"
    FROM reading_tasks AS task LEFT JOIN questions AS question ON question.id = task.question_id
    WHERE task.user_id = ${userId} AND task.kind <> 'search'
    ORDER BY task.reading_id, task.position
  `.execute(currentDatabase());
  return rows;
}

function describeFloor(floor: Floor): WaitingFloor {
  const { position, name, storey, state, isAsking, problem, tryNumber, canTryAgain, isInFable } = floor;
  return { position, name, storey, state: shownState(state, isAsking), problem, tryNumber, canTryAgain, isInFable };
}
