import type { Migration } from "./migration.ts";

export const earlierReadings: Migration = {
  name: "earlier-readings",
  sql: "UPDATE reading_tasks SET in_fable = true WHERE state IN ('done', 'failed');",
};
