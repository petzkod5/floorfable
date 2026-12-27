import type { Migration } from "./migration.ts";

export const backups: Migration = {
  name: "backups",
  sql: `
    CREATE TABLE last_backup (
      is_only_row boolean PRIMARY KEY DEFAULT true CHECK (is_only_row),
      taken_at timestamptz(3) NOT NULL
    );

    ALTER TABLE pictures ADD COLUMN is_lost boolean NOT NULL DEFAULT false;
    CREATE VIEW backed_up_pictures AS
      SELECT id, key, size FROM pictures
      WHERE kind = 'prepared' AND NOT is_lost AND (
        EXISTS (SELECT FROM fable_floors AS floor WHERE floor.picture_id = pictures.id)
        OR EXISTS (SELECT FROM reading_tasks AS task WHERE task.picture_id = pictures.id)
      );
    CREATE VIEW backup_list AS
      SELECT json_build_object(
        'takenAt', now(),
        'pictures', coalesce(json_agg(json_build_object('key', key, 'size', size)), '[]'::json)
      ) AS list
      FROM backed_up_pictures;
  `,
};
