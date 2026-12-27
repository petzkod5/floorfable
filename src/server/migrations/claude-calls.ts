import type { Migration } from "./migration.ts";

export const claudeCalls: Migration = {
  name: "claude-calls",
  sql: `
    ALTER TABLE claude_calls
      ADD COLUMN feature text
        CHECK (feature IN ('plan-search', 'plan-reading', 'second-look', 'read-again', 'design')),
      ADD COLUMN effort text,
      ADD COLUMN answered_by text,
      ADD COLUMN ended_at timestamptz(3),
      ADD COLUMN outcome text CHECK ((outcome IS NULL) = (ended_at IS NULL));
  `,
};
