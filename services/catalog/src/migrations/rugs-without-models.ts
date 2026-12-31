import type { Migration } from "./migration.ts";

const REASON = "The 3D generators lose the pattern of a rug.";

export const rugsWithoutModels: Migration = {
  version: 7,
  name: "007_rugs_without_models",
  sql: `
UPDATE model_jobs j SET status = 'failed', error = '${REASON}', lease_expires_at = NULL, finished_at = coalesce(j.finished_at, now())
FROM products p
WHERE p.id = j.product_id AND p.published->>'category' = 'rug' AND j.status <> 'failed'
  AND NOT EXISTS (SELECT 1 FROM model_reviews r WHERE r.job_id = j.id);

UPDATE model_reviews r SET refusal = '${REASON}'
FROM model_jobs j JOIN products p ON p.id = j.product_id
WHERE j.id = r.job_id AND p.published->>'category' = 'rug' AND r.choice = 'picked' AND r.refusal IS NULL;

DELETE FROM published_models m USING products p
WHERE p.id = m.product_id AND p.published->>'category' = 'rug';
`,
};
