import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";

export type History = { began: Date | null; recordedSince: Date | null; completeSince: Date | null };

const NOTHING_YET: History = { began: null, recordedSince: null, completeSince: null };

export async function readHistory(): Promise<History> {
  const { rows } = await sql<History>`
    WITH events AS (
      SELECT min(at) AS beginning FROM usage_events
    ), days AS (
      SELECT min(day)::timestamp AT TIME ZONE 'UTC' AS beginning, (max(day) + 1)::timestamp AT TIME ZONE 'UTC' AS ending
      FROM usage_days
    ), calls AS (
      SELECT min(asked_at) AS beginning FROM claude_calls
    )
    SELECT least(calls.beginning, days.beginning, events.beginning) AS began,
      least(days.beginning, events.beginning) AS "recordedSince",
      coalesce(days.ending, events.beginning) AS "completeSince"
    FROM events CROSS JOIN days CROSS JOIN calls
  `.execute(currentDatabase());
  return rows[0] ?? NOTHING_YET;
}
