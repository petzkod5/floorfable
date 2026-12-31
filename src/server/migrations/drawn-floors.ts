import type { Migration } from "./migration.ts";

export const drawnFloors: Migration = {
  name: "drawn-floors",
  sql: `
    ALTER TABLE fable_floors ADD COLUMN drawn_id uuid;
    ALTER TABLE fable_floors DROP CONSTRAINT fable_floors_check;
    ALTER TABLE fable_floors ADD CONSTRAINT fable_floors_one_origin
      CHECK (num_nonnulls(picture_id, built_in_picture, drawn_id) = 1);
  `,
};
