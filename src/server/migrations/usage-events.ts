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
    CREATE UNIQUE INDEX usage_events_of_a_day ON usage_events(user_id, name, ((at AT TIME ZONE 'UTC')::date))
      WHERE name IN ('visited', 'stores-browsed') AND user_id IS NOT NULL;
    CREATE UNIQUE INDEX usage_events_of_a_fable_and_day
      ON usage_events(user_id, fable_id, name, ((at AT TIME ZONE 'UTC')::date))
      WHERE name IN ('fable-opened', 'fable-edited') AND user_id IS NOT NULL AND fable_id IS NOT NULL;
  `,
};
