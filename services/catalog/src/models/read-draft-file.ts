import type { Pool } from "../database.ts";
import type { PrivateStorage } from "../storage.ts";
import { JOBS_OF_STORES } from "./jobs-of-stores.ts";

export type DraftFile = "shape" | "texture";
type DraftDeps = { pool: Pool; storage: PrivateStorage };

export async function readDraftFile(
  { pool, storage }: DraftDeps,
  draftId: string,
  file: DraftFile,
): Promise<Buffer | null> {
  const { rows } = await pool.query<{ key: string | null }>(
    `SELECT CASE $2 WHEN 'shape' THEN d.shape_key ELSE d.texture_key END AS key
     FROM ${JOBS_OF_STORES} JOIN model_drafts d ON d.job_id = j.id
     WHERE d.id = $1 AND s.enabled AND s.make_models`,
    [draftId, file],
  );
  const key = rows[0]?.key ?? null;
  return key === null ? null : storage.getPrivate(key);
}
