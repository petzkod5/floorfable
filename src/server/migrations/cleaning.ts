import type { Migration } from "./migration.ts";

export const cleaning: Migration = {
  name: "cleaning",
  sql: `
    CREATE TABLE cleaning (
      is_only_row boolean PRIMARY KEY DEFAULT true CHECK (is_only_row),
      began_at timestamptz(3) NOT NULL,
      claim uuid,
      lease_until timestamptz(3),
      CHECK ((claim IS NULL) = (lease_until IS NULL))
    );
    INSERT INTO cleaning (began_at) VALUES ('epoch');

    CREATE INDEX ended_readings ON readings(user_id, ended_at) WHERE ended_at IS NOT NULL;
    ALTER TABLE users ADD COLUMN link_until timestamptz(3);
  `,
};
