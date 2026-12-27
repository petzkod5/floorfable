import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import type { ReadingProblem } from "../../lib/readings.ts";
import type { EndedReadings, ReadingQuality } from "../../lib/usage.ts";
import { currentDatabase } from "../current-database.ts";
import { isIn } from "./left-out.ts";
import type { LeftOut } from "./left-out.ts";
import type { Period } from "./period.ts";

type Kind = EndedReadings["kind"];
type EndedRow = Omit<EndedReadings, "kind"> & { kind: Kind | null; problem: ReadingProblem | null; homes: number };
type Judged = { readings: ReadingQuality; homesRead: number };

export async function judgeReadings(period: Period, leftOut: LeftOut): Promise<Judged> {
  const rows = await judgeEnded(latestEnds(period, leftOut));
  return {
    readings: { ended: rows.flatMap((row) => toEnded(row)), problems: rows.flatMap((row) => toProblem(row)) },
    homesRead: rows.find(({ kind }) => kind === "floor")?.homes ?? 0,
  };
}

function toEnded({ kind, problem: _problem, homes: _homes, ...ended }: EndedRow): EndedReadings[] {
  return kind === null ? [] : [{ kind, ...ended }];
}

function toProblem({ kind, problem, failed }: EndedRow): ReadingQuality["problems"] {
  return kind !== null || problem === null || failed === 0 ? [] : [{ problem, times: failed }];
}

function latestEnds({ from, to }: Period, leftOut: LeftOut): RawBuilder<unknown> {
  return sql`
    SELECT * FROM (
      SELECT DISTINCT ON (user_id, reading, position) event.at, event.fable_id, ended.*
      FROM usage_events AS event CROSS JOIN LATERAL jsonb_to_record(event.details) AS ended(
        reading text, position integer, kind text, result text, problem text,
        "whichAnswer" text, "neededSecondLook" boolean, seconds jsonb
      )
      WHERE event.name = 'reading-ended' AND event.at >= ${from} AND NOT ${isIn(leftOut, sql`event.user_id`)}
      ORDER BY user_id, reading, position, event.at DESC, event.id DESC
    ) AS newest
    WHERE at < ${to}
  `;
}

async function judgeEnded(latest: RawBuilder<unknown>): Promise<EndedRow[]> {
  const { rows } = await sql<EndedRow>`
    WITH latest AS (${latest}), timed AS (
      SELECT *, CASE WHEN result <> 'cancelled' THEN (seconds ->> 'waited')::double precision
        + (seconds ->> 'prepared')::double precision + (seconds ->> 'asked')::double precision END AS wait
      FROM latest
    )
    SELECT kind, problem, count(*) FILTER (WHERE result = 'done') AS done,
      count(*) FILTER (WHERE result = 'failed') AS failed,
      count(*) FILTER (WHERE result = 'cancelled') AS cancelled,
      count(*) FILTER (WHERE result <> 'cancelled' AND "neededSecondLook") AS "secondLooks",
      count(*) FILTER (WHERE result = 'done' AND "whichAnswer" = 'saved') AS "savedAnswers",
      percentile_disc(0.5) WITHIN GROUP (ORDER BY wait) AS "halfWithin",
      percentile_disc(0.9) WITHIN GROUP (ORDER BY wait) AS "mostWithin",
      count(DISTINCT reading) FILTER (WHERE result = 'done' AND fable_id IS NULL) AS homes
    FROM timed GROUP BY GROUPING SETS ((kind), (problem))
    ORDER BY array_position(ARRAY['search', 'floor', 'again'], kind), failed DESC, problem
  `.execute(currentDatabase());
  return rows;
}
