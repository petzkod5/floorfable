import type { Migration } from "./migration.ts";

export const glassOfModels: Migration = {
  version: 9,
  name: "009_glass_of_models",
  sql: `
ALTER TABLE model_reviews ADD COLUMN glass TEXT;
ALTER TABLE model_reviews ADD CHECK (choice = 'picked' OR glass IS NULL);
`,
};
