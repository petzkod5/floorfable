import type { Migration } from "./migration.ts";

export const publishedModels: Migration = {
  version: 6,
  name: "006_published_models",
  sql: `
ALTER TABLE sources ADD COLUMN models_refused BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE model_reviews ADD COLUMN refusal TEXT;
ALTER TABLE model_reviews ADD COLUMN publish_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE model_reviews ADD COLUMN next_publish_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE TABLE published_models (
  product_id TEXT PRIMARY KEY REFERENCES products (id),
  job_id BIGINT NOT NULL UNIQUE REFERENCES model_jobs (id),
  shape_key TEXT NOT NULL,
  texture_key TEXT NOT NULL,
  size JSONB NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`,
};
