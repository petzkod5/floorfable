import { transaction } from "../database.ts";
import type { Pool } from "../database.ts";
import type { PrivateStorage } from "../storage.ts";
import { checkFiles } from "./check-files.ts";
import type { DraftFiles } from "./check-files.ts";
import { assertHeld, whileHeld } from "./jobs.ts";
import type { HeldJob } from "./jobs.ts";

export type Draft = {
  generator: string;
  version: string;
  seed: number;
  settings: Readonly<Record<string, unknown>>;
  problems: readonly string[];
  files: DraftFiles | null;
};

type DraftDeps = { pool: Pool; storage: PrivateStorage };
type DraftKeys = { shape: string; texture: string };

export async function saveDraft({ pool, storage }: DraftDeps, job: HeldJob, draft: Draft): Promise<void> {
  await transaction(pool, async (client) => assertHeld(client, job));
  const folder = `drafts/${job.id}/${draft.generator}/${job.token}`;
  const keys = draft.files && (await storeFiles(storage, folder, draft.files));
  const { generator, version, seed, settings, problems } = draft;
  await whileHeld(pool, job, async (client) =>
    client.query(
      `INSERT INTO model_drafts (job_id, generator, generator_version, seed, settings, problems, shape_key, texture_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (job_id, generator) DO UPDATE SET generator_version = excluded.generator_version, seed = excluded.seed,
         settings = excluded.settings, problems = excluded.problems, shape_key = excluded.shape_key,
         texture_key = excluded.texture_key, created_at = now()`,
      [job.id, generator, version, seed, JSON.stringify(settings), problems, keys?.shape, keys?.texture],
    ),
  );
}

async function storeFiles(storage: PrivateStorage, folder: string, files: DraftFiles): Promise<DraftKeys> {
  await checkFiles(files);
  const keys = { shape: `${folder}/shape.glb`, texture: `${folder}/texture.webp` };
  await storage.putPrivate(keys.shape, files.shape, "model/gltf-binary");
  await storage.putPrivate(keys.texture, files.texture, "image/webp");
  return keys;
}
