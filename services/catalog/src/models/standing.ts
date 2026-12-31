import { IS_ALLOWED, MAY_HAVE_MODEL } from "./jobs-of-stores.ts";
import { LACKS_PICTURE, MODEL_PICTURE } from "./model-picture.ts";
import type { Vector } from "./shape/affine.ts";

export type ModelStanding =
  | { status: "none" | "queued" | "failed" }
  | { status: "ready"; shapeKey: string; textureKey: string; size: Vector };

const PUBLISHED_MODEL = `SELECT json_build_object('status', 'ready', 'shapeKey', m.shape_key, 'textureKey', m.texture_key, 'size', m.size)
  FROM published_models m WHERE m.product_id = p.id AND ${MAY_HAVE_MODEL}`;

const LATEST_JOB = `SELECT json_build_object('status', CASE
    WHEN r.choice = 'neither' THEN 'none'
    WHEN r.refusal IS NOT NULL OR j.status = 'failed' OR ${LACKS_PICTURE} THEN 'failed'
    ELSE 'queued' END)
  FROM model_jobs j JOIN sources s ON s.id = p.source_id LEFT JOIN model_reviews r ON r.job_id = j.id
  WHERE j.product_id = p.id AND ${IS_ALLOWED}
    AND (j.picture_key IS NULL OR j.picture_key = ${MODEL_PICTURE} OR (r.choice = 'picked' AND r.refusal IS NULL))
  ORDER BY j.id DESC LIMIT 1`;

export const MODEL_OF_PRODUCT = `coalesce((${PUBLISHED_MODEL}), (${LATEST_JOB}))`;
