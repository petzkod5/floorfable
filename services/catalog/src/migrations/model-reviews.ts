import type { Migration } from "./migration.ts";

export const modelReviews: Migration = {
  version: 5,
  name: "005_model_reviews",
  sql: `
ALTER TABLE model_jobs ADD COLUMN round INTEGER NOT NULL DEFAULT 1;
ALTER TABLE model_jobs DROP CONSTRAINT model_jobs_product_id_picture_key_key;
ALTER TABLE model_jobs ADD UNIQUE (product_id, picture_key, round);
CREATE INDEX model_jobs_ended ON model_jobs (status, placed DESC, id) WHERE status <> 'waiting';

ALTER TABLE model_drafts ADD UNIQUE (job_id, id);

CREATE TABLE model_reviews (
  job_id BIGINT PRIMARY KEY REFERENCES model_jobs (id),
  choice TEXT NOT NULL CHECK (choice IN ('picked', 'neither', 'again')),
  draft_id BIGINT,
  quarter_turns SMALLINT NOT NULL DEFAULT 0 CHECK (quarter_turns BETWEEN 0 AND 3),
  reviewer_id TEXT NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (job_id, draft_id) REFERENCES model_drafts (job_id, id),
  CHECK ((choice = 'picked') = (draft_id IS NOT NULL)),
  CHECK (choice = 'picked' OR quarter_turns = 0)
);
`,
};
