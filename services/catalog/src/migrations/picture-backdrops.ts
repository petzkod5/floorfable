import type { Migration } from "./migration.ts";

export const pictureBackdrops: Migration = {
  version: 7,
  name: "007_picture_backdrops",
  sql: `
ALTER TABLE product_images ADD COLUMN backdrop TEXT CHECK (backdrop IN ('plain', 'empty-room', 'other'));
CREATE INDEX product_images_unjudged ON product_images (id) WHERE status = 'stored' AND backdrop IS NULL;
CREATE INDEX product_images_file ON product_images (storage_key) WHERE status = 'stored';

ALTER TABLE model_jobs ALTER COLUMN picture_key DROP NOT NULL;
ALTER TABLE model_jobs DROP CONSTRAINT model_jobs_product_id_picture_key_round_key;
ALTER TABLE model_jobs ADD UNIQUE NULLS NOT DISTINCT (product_id, picture_key, round);
`,
};
