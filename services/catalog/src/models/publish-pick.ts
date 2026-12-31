import { transaction } from "../database.ts";
import type { Client, Pool } from "../database.ts";
import type { Logger } from "../log.ts";
import { message } from "../message.ts";
import { toSceneSize } from "../scene-size.ts";
import type { ImageStorage, PrivateStorage } from "../storage.ts";
import type { PublishedProduct } from "../types.ts";
import { BadDraftError } from "./bad-draft-error.ts";
import type { DraftFiles } from "./check-files.ts";
import { JOBS_OF_STORES, MAY_HAVE_MODEL } from "./jobs-of-stores.ts";
import { prepareModel } from "./prepare-model.ts";
import { RefusedModelError } from "./shape/refused-model-error.ts";
import { lockModelsOf, modelFolder } from "./store-lock.ts";

export type PublishDeps = { pool: Pool; storage: ImageStorage & PrivateStorage; log: Logger };

type PickedModel = {
  jobId: string;
  productId: string;
  sourceId: string;
  shapeKey: string;
  textureKey: string;
  quarterTurns: number;
  glass: string | null;
  published: PublishedProduct;
};

const LONGEST_WAIT_MINUTES = 60;
const UNPUBLISHED_PICKS = `SELECT j.id AS "jobId", p.id AS "productId", s.id AS "sourceId", d.shape_key AS "shapeKey", d.texture_key AS "textureKey",
    r.quarter_turns AS "quarterTurns", r.glass, p.published
  FROM ${JOBS_OF_STORES} JOIN model_reviews r ON r.job_id = j.id JOIN model_drafts d ON d.id = r.draft_id
  WHERE r.choice = 'picked' AND r.refusal IS NULL AND s.enabled AND s.make_models AND ${MAY_HAVE_MODEL}
    AND NOT EXISTS (SELECT 1 FROM published_models m WHERE m.job_id = j.id)
    AND NOT EXISTS (
      SELECT 1 FROM model_reviews newer JOIN model_jobs o ON o.id = newer.job_id
      WHERE o.product_id = j.product_id AND newer.choice = 'picked' AND newer.refusal IS NULL AND newer.reviewed_at > r.reviewed_at)`;

export async function publishNextPick(deps: PublishDeps): Promise<boolean> {
  const { rows } = await deps.pool.query<PickedModel>(
    `${UNPUBLISHED_PICKS} AND r.next_publish_at <= now() ORDER BY j.placed DESC, r.reviewed_at LIMIT 1`,
  );
  const [pick] = rows;
  if (!pick) {
    return false;
  }
  try {
    await transaction(deps.pool, async (client) => publishOnce(client, pick, deps));
  } catch (error) {
    await postpone(deps.pool, pick);
    deps.log.warn(`${pick.productId}: couldn't publish its 3D model, trying again later: ${message(error)}`);
  }
  return true;
}

async function publishOnce(
  client: Client,
  { jobId, sourceId }: PickedModel,
  { storage, log }: PublishDeps,
): Promise<void> {
  await lockModelsOf(client, sourceId);
  const { rows } = await client.query<PickedModel>(`${UNPUBLISHED_PICKS} AND j.id = $1`, [jobId]);
  const [pick] = rows;
  if (!pick) {
    return;
  }
  try {
    await publish(client, pick, storage);
    log.info(`${pick.productId}: published its 3D model.`);
  } catch (error) {
    if (!(error instanceof RefusedModelError || error instanceof BadDraftError)) {
      throw error;
    }
    const refusal = `The picked model can't be published. ${error.message}`;
    await client.query("UPDATE model_reviews SET refusal = $2 WHERE job_id = $1", [jobId, refusal]);
    log.warn(`${pick.productId}: ${refusal}`);
  }
}

async function publish(client: Client, pick: PickedModel, storage: PublishDeps["storage"]): Promise<void> {
  const { shape, texture, size } = await prepareModel(await readDraft(pick, storage), {
    quarterTurns: pick.quarterTurns,
    glass: pick.glass,
    allowedSizes: pick.published.variants
      .toSorted((one, other) => Number(other.active) - Number(one.active))
      .map((variant) => toSceneSize(variant)),
  });
  const folder = modelFolder(pick.sourceId);
  const [shapeKey, textureKey] = [`${folder}${shape.name}`, `${folder}${texture.name}`];
  await storage.put(shapeKey, shape.body, "model/gltf-binary");
  await storage.put(textureKey, texture.body, "image/webp");
  await client.query(
    `INSERT INTO published_models (product_id, job_id, shape_key, texture_key, size) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (product_id) DO UPDATE SET job_id = excluded.job_id, shape_key = excluded.shape_key,
       texture_key = excluded.texture_key, size = excluded.size, published_at = now()`,
    [pick.productId, pick.jobId, shapeKey, textureKey, JSON.stringify(size)],
  );
}

async function readDraft({ shapeKey, textureKey }: PickedModel, storage: PrivateStorage): Promise<DraftFiles> {
  const [shape, texture] = await Promise.all([storage.getPrivate(shapeKey), storage.getPrivate(textureKey)]);
  if (!shape || !texture) {
    throw new RefusedModelError("Its files are gone.");
  }
  return { shape, texture };
}

async function postpone(pool: Pool, { jobId }: PickedModel): Promise<void> {
  await pool.query(
    `UPDATE model_reviews SET publish_attempts = publish_attempts + 1,
       next_publish_at = now() + least($2, power(2, least(publish_attempts, 10))) * interval '1 minute'
     WHERE job_id = $1`,
    [jobId, LONGEST_WAIT_MINUTES],
  );
}
