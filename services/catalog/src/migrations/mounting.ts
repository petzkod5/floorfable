import type { Migration } from "./migration.ts";

export const mounting: Migration = {
  version: 2,
  name: "002_mounting",
  sql: `
ALTER TABLE products ADD COLUMN mounting TEXT NOT NULL DEFAULT 'unknown'
  CHECK (mounting IN ('floor', 'tabletop', 'wall', 'ceiling', 'unknown'));

UPDATE products SET mounting = 'floor'
WHERE category NOT IN ('lamp', 'mirror') AND title !~* '\\y(wall|floating|hanging)\\y';
`,
};
