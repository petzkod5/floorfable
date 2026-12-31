import type { Pool } from "../database.ts";
import { MAY_HAVE_MODEL } from "./jobs-of-stores.ts";
import { followPictures, HAS_PICK, MODEL_PICTURE } from "./model-picture.ts";

export type Wanted = { products?: readonly string[]; category?: string; source?: string };

export async function queueModels(pool: Pool, { products, category, source }: Wanted): Promise<number> {
  await followPictures(pool);
  const { rowCount } = await pool.query(
    `WITH wanted AS (
       SELECT p.id, ${MODEL_PICTURE} AS picture_key, $1::text[] IS NOT NULL AS placed FROM products p
       WHERE state = 'published' AND ${MAY_HAVE_MODEL} AND NOT ${HAS_PICK} AND ($1::text[] IS NULL OR id = ANY($1))
         AND ($2::text IS NULL OR category = $2) AND ($3::text IS NULL OR source_id = $3)
     ), moved_up AS (
       UPDATE model_jobs j SET placed = true FROM wanted w
       WHERE j.product_id = w.id AND j.picture_key IS NOT DISTINCT FROM w.picture_key AND w.placed AND NOT j.placed
     )
     INSERT INTO model_jobs (product_id, picture_key, placed) SELECT id, picture_key, placed FROM wanted ORDER BY id
     ON CONFLICT (product_id, picture_key, round) DO NOTHING`,
    [products ?? null, category ?? null, source ?? null],
  );
  return rowCount ?? 0;
}
