import type { Migration } from "./migration.ts";

export const leftOutAccounts: Migration = {
  name: "left-out-accounts",
  sql: "ALTER TABLE users ADD COLUMN is_left_out boolean NOT NULL DEFAULT false;",
};
