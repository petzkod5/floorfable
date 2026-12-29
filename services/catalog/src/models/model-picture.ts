import type { Pool } from "../database.ts";
import { IS_ALLOWED, JOBS_OF_STORES } from "./jobs-of-stores.ts";

export const ONLY_OTHER_PICTURES =
  "None of its photos shows only the product. A photo of a room, or a close-up, would give a wrong model.";

const IS_SHARED = `EXISTS (SELECT 1 FROM product_images o
  WHERE o.sha256 = i.sha256 AND o.status = 'stored' AND o.active AND o.product_id <> i.product_id)`;

const HAS_BEGUN = `EXISTS (SELECT 1 FROM model_jobs e WHERE e.product_id = p.id AND e.picture_key = i.storage_key
  AND (e.attempts > 0 OR e.status <> 'waiting'))`;

export const MODEL_PICTURE = `(SELECT i.storage_key
  FROM jsonb_array_elements(p.published->'images') WITH ORDINALITY AS shown (image, place)
    JOIN product_images i ON i.product_id = p.id AND i.status = 'stored' AND i.storage_key = shown.image->>'key'
  WHERE i.backdrop = 'plain' OR (i.backdrop = 'empty-room' AND NOT ${IS_SHARED})
  ORDER BY ${HAS_BEGUN} DESC, i.backdrop = 'plain' DESC, shown.place LIMIT 1)`;

export const IS_WANTED = `${IS_ALLOWED} AND j.picture_key = ${MODEL_PICTURE}`;

export const LACKS_PICTURE = `(j.picture_key IS NULL AND ${MODEL_PICTURE} IS NULL AND NOT EXISTS (
  SELECT 1 FROM product_images i WHERE i.product_id = p.id
    AND ((i.status = 'stored' AND i.backdrop IS NULL) OR (i.status = 'pending' AND i.active AND i.attempts = 0))))`;

export const HAS_PICK = `EXISTS (SELECT 1 FROM model_jobs k JOIN model_reviews r ON r.job_id = k.id
  WHERE k.product_id = p.id AND r.choice = 'picked' AND r.refusal IS NULL
    AND p.published->'images' @> jsonb_build_array(jsonb_build_object('key', k.picture_key)))`;

export async function followPictures(pool: Pool): Promise<void> {
  await pool.query(
    `WITH newest AS (
       SELECT DISTINCT ON (j.product_id) j.id, j.product_id, ${MODEL_PICTURE} AS picture_key FROM ${JOBS_OF_STORES}
       WHERE j.status = 'waiting' AND (j.lease_expires_at IS NULL OR j.lease_expires_at <= now()) AND ${IS_ALLOWED}
         AND NOT EXISTS (SELECT 1 FROM model_drafts d WHERE d.job_id = j.id)
       ORDER BY j.product_id, j.id DESC
     ), free AS (
       SELECT j.id, n.picture_key FROM model_jobs j JOIN newest n ON n.id = j.id
       WHERE j.status = 'waiting' AND (j.lease_expires_at IS NULL OR j.lease_expires_at <= now())
         AND j.picture_key IS DISTINCT FROM n.picture_key
         AND NOT EXISTS (SELECT 1 FROM model_jobs o WHERE o.product_id = n.product_id AND o.picture_key IS NOT DISTINCT FROM n.picture_key)
       ORDER BY j.id FOR UPDATE OF j SKIP LOCKED
     )
     UPDATE model_jobs j SET picture_key = f.picture_key, round = 1, attempts = 0, next_attempt_at = now(), lease_expires_at = NULL, error = NULL
     FROM free f WHERE j.id = f.id`,
  );
}
