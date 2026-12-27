import { sql } from "kysely";

import type { Newcomers } from "../../lib/usage.ts";
import { currentDatabase } from "../current-database.ts";
import { isIn } from "./left-out.ts";
import type { LeftOut } from "./left-out.ts";
import { isWithin } from "./period.ts";
import type { Period } from "./period.ts";

const NOBODY: Newcomers = { joined: 0, started: 0, gotFloor: 0, saved: 0, edited: 0, cameBack: 0 };

export async function countNewcomers(period: Period, leftOut: LeftOut): Promise<Newcomers> {
  const { rows } = await sql<Newcomers>`
    WITH newcomers AS (
      SELECT id FROM users
      WHERE "emailVerified" AND ${isWithin(sql`"createdAt"`, period)} AND "createdAt" >= ${period.recordedFrom}
        AND NOT ${isIn(leftOut, sql`id`)}
    ), events AS MATERIALIZED (
      SELECT user_id, fable_id, at, name, details
      FROM usage_events JOIN newcomers ON newcomers.id = user_id
      WHERE name IN ('visited', 'reading-started', 'reading-ended', 'fable-saved', 'fable-edited')
    ), habits AS (
      SELECT user_id, bool_or(name = 'reading-started' AND details ->> 'kind' = 'home') AS has_started,
        max(at) FILTER (WHERE name = 'visited') AS last_visit
      FROM events GROUP BY user_id
    ), floors AS (
      SELECT user_id, reading, array_agg(fable_id) FILTER (WHERE is_saved) AS fables
      FROM (
        SELECT user_id, details ->> 'reading' AS reading, NULL AS fable_id, false AS is_saved FROM events
        WHERE name = 'reading-ended' AND details ->> 'kind' = 'floor' AND details ->> 'result' = 'done'
        UNION ALL
        SELECT user_id, jsonb_array_elements_text(details -> 'readings'), fable_id, true FROM events
        WHERE name = 'fable-saved'
      ) AS floors_and_fables
      GROUP BY user_id, reading HAVING bool_or(NOT is_saved)
    ), fables AS (
      SELECT user_id, min(edited_at) FILTER (WHERE fable_id IS NOT NULL) AS edited_at
      FROM (
        SELECT user_id, unnest(fables) AS fable_id, NULL::timestamptz AS edited_at FROM floors
        UNION ALL
        SELECT user_id, fable_id, at FROM events
        WHERE name = 'fable-edited' AND (details -> 'changed') - 'floors' <> '[]'
      ) AS saved_and_edited
      GROUP BY user_id, fable_id HAVING bool_or(edited_at IS NULL)
    ), saved AS (
      SELECT user_id, min(edited_at) AS first_edit FROM fables GROUP BY user_id
    ), with_floor AS (
      SELECT DISTINCT user_id FROM floors
    )
    SELECT count(*) AS joined, count(*) FILTER (WHERE has_started OR with_floor.user_id IS NOT NULL) AS started,
      count(with_floor.user_id) AS "gotFloor", count(saved.user_id) AS saved,
      count(first_edit) AS edited,
      count(*) FILTER (WHERE date_trunc('week', last_visit, 'UTC') > date_trunc('week', first_edit, 'UTC')) AS "cameBack"
    FROM newcomers LEFT JOIN habits ON habits.user_id = newcomers.id
      LEFT JOIN with_floor ON with_floor.user_id = newcomers.id LEFT JOIN saved ON saved.user_id = newcomers.id
  `.execute(currentDatabase());
  return rows[0] ?? NOBODY;
}
