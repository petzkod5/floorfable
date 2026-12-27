import type { Migration } from "./migration.ts";

export const thumbnails: Migration = {
  name: "thumbnails",
  sql: "ALTER TABLE pictures ADD COLUMN thumbnail bytea;",
};
