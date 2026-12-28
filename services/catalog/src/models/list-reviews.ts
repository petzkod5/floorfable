import type { Pool } from "../database.ts";
import type { PublishedProduct } from "../types.ts";
import { IS_WANTED, JOBS_OF_STORES } from "./jobs.ts";

type ListedDraft = {
  id: string;
  generator: string;
  version: string;
  seed: number;
  problems: string[];
  hasFiles: boolean;
};

export type EndedJob = {
  id: string;
  productId: string;
  mounting: string;
  pictureKey: string;
  published: PublishedProduct;
  placed: boolean;
  attempts: number;
  error: string | null;
  endedAt: Date;
  drafts: ListedDraft[];
};

type Part = { total: number; items: EndedJob[] };

const PAGE = 50;

export async function listReviews(pool: Pool): Promise<{ waiting: Part; failed: Part }> {
  const [waiting, failed] = await Promise.all([listEnded(pool, "drafted"), listEnded(pool, "failed")]);
  return { waiting, failed };
}

async function listEnded(pool: Pool, status: "drafted" | "failed"): Promise<Part> {
  const { rows } = await pool.query<EndedJob & { total: number }>(
    `SELECT j.id, j.product_id AS "productId", p.mounting, j.picture_key AS "pictureKey", p.published, j.placed, j.attempts,
       coalesce(r.refusal, j.error) AS error, coalesce(r.reviewed_at, j.finished_at) AS "endedAt", count(*) OVER ()::integer AS total,
       ARRAY(SELECT json_build_object('id', d.id::text, 'generator', d.generator, 'version', d.generator_version, 'seed', d.seed,
           'problems', d.problems, 'hasFiles', d.shape_key IS NOT NULL)
         FROM model_drafts d WHERE d.job_id = j.id ORDER BY d.generator) AS drafts
     FROM ${JOBS_OF_STORES} LEFT JOIN model_reviews r ON r.job_id = j.id
     WHERE j.status <> 'waiting' AND ${IS_WANTED}
       AND CASE WHEN r.job_id IS NULL THEN j.status WHEN r.choice = 'picked' AND r.refusal IS NOT NULL THEN 'failed' END = $1
     ORDER BY j.placed DESC, j.id LIMIT $2`,
    [status, PAGE],
  );
  return { total: rows[0]?.total ?? 0, items: rows };
}
