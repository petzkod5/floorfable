import type { Migration } from "./migration.ts";

export const modelJobs: Migration = {
  version: 4,
  name: "004_model_jobs",
  sql: `
ALTER TABLE sources ADD COLUMN make_models BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE model_jobs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products (id),
  picture_key TEXT NOT NULL,
  placed BOOLEAN NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'drafted', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  lease_token BIGINT NOT NULL DEFAULT 0,
  lease_expires_at TIMESTAMPTZ,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  UNIQUE (product_id, picture_key)
);
CREATE INDEX model_jobs_waiting ON model_jobs (placed DESC, id) WHERE status = 'waiting';

CREATE TABLE model_drafts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  job_id BIGINT NOT NULL REFERENCES model_jobs (id),
  generator TEXT NOT NULL,
  generator_version TEXT NOT NULL,
  seed BIGINT NOT NULL,
  settings JSONB NOT NULL,
  problems TEXT[] NOT NULL,
  shape_key TEXT,
  texture_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, generator),
  CHECK ((shape_key IS NULL) = (texture_key IS NULL)),
  CHECK (shape_key IS NOT NULL OR cardinality(problems) > 0)
);
`,
};
