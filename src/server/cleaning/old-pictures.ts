import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";

const IS_USED = sql<boolean>`(
  EXISTS (SELECT FROM fable_floors AS floor WHERE floor.picture_id = pictures.id)
  OR EXISTS (SELECT FROM reading_tasks AS task WHERE task.picture_id = pictures.id)
  OR EXISTS (SELECT FROM reading_tasks AS task WHERE task.upload_id = pictures.id)
  OR EXISTS (SELECT FROM task_pages AS page WHERE page.upload_id = pictures.id)
)`;

export async function deleteOldPictures(userId: string): Promise<void> {
  await letGoOfFailedUploads(userId);
  await markUnused(userId);
  await sql`
    DELETE FROM pictures
    WHERE user_id = ${userId} AND NOT ${IS_USED} AND CASE
      WHEN kind = 'upload' OR NOT is_stored THEN created_at <= clock_timestamp() - interval '1 day'
      ELSE unused_since <= clock_timestamp() - interval '7 days'
    END
  `.execute(currentDatabase());
}

async function letGoOfFailedUploads(userId: string): Promise<void> {
  await sql`
    UPDATE reading_tasks SET upload_id = NULL
    WHERE user_id = ${userId} AND state = 'failed' AND upload_id IS NOT NULL
      AND greatest(waiting_since, preparing_since, prepared_at) <= clock_timestamp() - interval '1 day'
  `.execute(currentDatabase());
}

async function markUnused(userId: string): Promise<void> {
  await sql`
    UPDATE pictures SET unused_since = CASE WHEN ${IS_USED} THEN NULL ELSE clock_timestamp() END
    WHERE user_id = ${userId} AND kind = 'prepared' AND is_stored AND (unused_since IS NOT NULL) = ${IS_USED}
  `.execute(currentDatabase());
}
