import type { Migration } from "./migration.ts";

export const pictures: Migration = {
  name: "pictures",
  sql: `
    CREATE TABLE pictures (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind text NOT NULL CHECK (kind IN ('upload', 'prepared')),
      key uuid NOT NULL UNIQUE,
      size integer NOT NULL CHECK (size > 0),
      is_stored boolean NOT NULL DEFAULT false,
      type text CHECK (type IN ('image/png', 'image/jpeg')),
      width integer,
      height integer,
      made_from uuid,
      created_at timestamptz(3) NOT NULL DEFAULT now(),
      unused_since timestamptz(3),
      CHECK (kind = 'upload' OR (type IS NOT NULL AND width IS NOT NULL AND height IS NOT NULL))
    );
    CREATE INDEX pictures_by_user ON pictures(user_id);

    CREATE TABLE deleted_files (
      key uuid PRIMARY KEY,
      deleted_at timestamptz(3) NOT NULL DEFAULT now()
    );
    CREATE FUNCTION note_deleted_file() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        INSERT INTO deleted_files (key) VALUES (OLD.key);
        RETURN NULL;
      END
    $$;
    CREATE TRIGGER note_deleted_file AFTER DELETE ON pictures
      FOR EACH ROW EXECUTE FUNCTION note_deleted_file();

    DELETE FROM fables;
    ALTER TABLE fable_floors
      DROP COLUMN picture,
      DROP COLUMN picture_type,
      ADD COLUMN picture_id uuid REFERENCES pictures(id) DEFERRABLE INITIALLY DEFERRED,
      ADD COLUMN built_in_picture text,
      ADD CHECK (num_nonnulls(picture_id, built_in_picture) = 1);
    CREATE INDEX fable_floors_by_picture ON fable_floors(picture_id);
  `,
};
