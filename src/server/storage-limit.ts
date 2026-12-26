import { sql } from "kysely";

import { currentDatabase } from "./current-database.ts";

type Room = { inFables: number; inUploads: number; altogether: number };
export type NoRoom = "full-of-fables" | "full-of-uploads" | "full-of-leftovers";

const GIGABYTE = 1024 ** 3;
const MOST_IN_USE = GIGABYTE;
const MOST_ALTOGETHER = 2 * GIGABYTE;
const LEAST_FOR_AN_UPLOAD = 5 * 1024 * 1024;

export async function findNoRoom(userId: string, uploadSize: number): Promise<NoRoom | null> {
  const needed = Math.max(uploadSize, LEAST_FOR_AN_UPLOAD);
  const { inFables, inUploads, altogether } = await addUpRoom(userId);
  if (altogether + needed > MOST_ALTOGETHER) {
    return "full-of-leftovers";
  }
  if (inFables + inUploads + needed <= MOST_IN_USE) {
    return null;
  }
  return inFables >= inUploads ? "full-of-fables" : "full-of-uploads";
}

async function addUpRoom(userId: string): Promise<Room> {
  const { rows } = await sql<Room>`
    SELECT
      coalesce(sum(room), 0) AS altogether,
      coalesce(sum(room) FILTER (WHERE kind = 'upload'), 0) AS "inUploads",
      coalesce(sum(room) FILTER (WHERE has_fable), 0) AS "inFables"
    FROM (
      SELECT
        kind,
        CASE kind WHEN 'upload' THEN greatest(size, ${LEAST_FOR_AN_UPLOAD}) ELSE size END AS room,
        EXISTS (SELECT FROM fable_floors WHERE picture_id = pictures.id) AS has_fable
      FROM pictures
      WHERE user_id = ${userId}
    ) AS theirs
  `.execute(currentDatabase());
  return rows[0] ?? { inFables: 0, inUploads: 0, altogether: 0 };
}
