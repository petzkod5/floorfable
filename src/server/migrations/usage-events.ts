import type { Migration } from "./migration.ts";

export const usageEvents: Migration = {
  name: "usage-events",
  sql: `
    CREATE TABLE usage_events (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      at timestamptz(3) NOT NULL,
      user_id text REFERENCES users(id) ON DELETE SET NULL,
      fable_id uuid REFERENCES fables(id) ON DELETE SET NULL,
      name text NOT NULL,
      details jsonb NOT NULL
    );
    CREATE INDEX usage_events_by_user ON usage_events(user_id, at);
    CREATE INDEX usage_events_by_fable ON usage_events(fable_id);
    CREATE UNIQUE INDEX usage_events_once_a_day ON usage_events(user_id, name, ((at AT TIME ZONE 'UTC')::date))
      NULLS DISTINCT WHERE name IN ('visited', 'stores-browsed');
    CREATE UNIQUE INDEX usage_events_once_a_day_and_fable
      ON usage_events(user_id, fable_id, name, ((at AT TIME ZONE 'UTC')::date))
      NULLS DISTINCT WHERE name IN ('fable-opened', 'fable-edited');
  `,
};

export const usageDays: Migration = {
  name: "usage-days",
  sql: `
    CREATE TABLE usage_days (
      day date NOT NULL,
      name text NOT NULL,
      times integer NOT NULL,
      times_without_admins integer NOT NULL,
      PRIMARY KEY (day, name)
    );
    CREATE INDEX usage_events_by_time ON usage_events(at);
  `,
};
