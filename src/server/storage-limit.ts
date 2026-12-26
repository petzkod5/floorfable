import { sql } from "kysely";

import { currentDatabase } from "./current-database.ts";

type Room = { inUse: number; altogether: number };
export type NoRoom = "too-much-in-use" | "too-much-altogether";

const GIGABYTE = 1024 ** 3;
const MOST_IN_USE = GIGABYTE;
const MOST_ALTOGETHER = 2 * GIGABYTE;
const LEAST_FOR_AN_UPLOAD = 5 * 1024 * 1024;

export async function findNoRoom(userId: string, uploadSize: number): Promise<NoRoom | null> {
  const needed = Math.max(uploadSize, LEAST_FOR_AN_UPLOAD);
  const { inUse, altogether } = await addUpRoom(userId);
  if (altogether + needed > MOST_ALTOGETHER) {
    return "too-much-altogether";
  }
  return inUse + needed > MOST_IN_USE ? "too-much-in-use" : null;
}

async function addUpRoom(userId: string): Promise<Room> {
  const { rows } = await sql<Room>`
    SELECT coalesce(sum(room), 0) AS altogether, coalesce(sum(room) FILTER (WHERE is_used), 0) AS "inUse"
    FROM (
      SELECT
        CASE kind WHEN 'upload' THEN greatest(size, ${LEAST_FOR_AN_UPLOAD}) ELSE size END AS room,
        kind = 'upload' OR EXISTS (SELECT FROM fable_floors WHERE picture_id = pictures.id) AS is_used
      FROM pictures
      WHERE user_id = ${userId}
    ) AS theirs
  `.execute(currentDatabase());
  return rows[0] ?? { inUse: 0, altogether: 0 };
}
