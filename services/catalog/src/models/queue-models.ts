import type { Pool } from "../database.ts";

export type Wanted = { products?: readonly string[]; category?: string; source?: string };

export async function queueModels(pool: Pool, { products, category, source }: Wanted): Promise<number> {
  const { rows } = await pool.query<{ added: boolean }>(
    `INSERT INTO model_jobs (product_id, picture_key, placed)
     SELECT id, published->'images'->0->>'key', $1::text[] IS NOT NULL FROM products
     WHERE state = 'published' AND ($1::text[] IS NULL OR id = ANY($1))
       AND ($2::text IS NULL OR category = $2) AND ($3::text IS NULL OR source_id = $3)
     ORDER BY id
     ON CONFLICT (product_id, picture_key) DO UPDATE SET placed = true WHERE excluded.placed AND NOT model_jobs.placed
     RETURNING xmax = 0 AS added`,
    [products ?? null, category ?? null, source ?? null],
  );
  return rows.filter(({ added }) => added).length;
}
