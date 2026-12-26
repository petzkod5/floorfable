import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import { currentDatabase, transact } from "../current-database.ts";
import { holdTaking } from "../locks.ts";
import { NEW_LEASE } from "./claims.ts";

export type TakenTask = {
  claim: string;
  userId: string;
  readingId: string;
  position: number;
  kind: "floor" | "again";
  uploadId: string | null;
  pictureId: string | null;
};

export async function takeTask(): Promise<TakenTask | null> {
  const claim = randomUUID();
  const { rows } = await transact(async () => {
    await holdTaking("tasks");
    return sql<TakenTask>`
      UPDATE reading_tasks
      SET state = 'preparing', claim = ${claim}, lease_until = ${NEW_LEASE}, preparing_since = clock_timestamp()
      WHERE (user_id, reading_id, position) = (
        SELECT task.user_id, task.reading_id, task.position
        FROM reading_tasks AS task
        JOIN readings AS reading ON reading.user_id = task.user_id AND reading.id = task.reading_id
        WHERE task.state = 'waiting' AND task.kind <> 'search'
          AND NOT EXISTS (SELECT FROM reading_tasks AS other WHERE other.user_id = task.user_id AND other.state = 'preparing')
        ORDER BY reading.asked_at, reading.id, task.position
        LIMIT 1 FOR UPDATE OF task SKIP LOCKED
      )
      RETURNING claim, user_id AS "userId", reading_id AS "readingId", position, kind,
        upload_id AS "uploadId", picture_id AS "pictureId"
    `.execute(currentDatabase());
  });
  return rows[0] ?? null;
}
