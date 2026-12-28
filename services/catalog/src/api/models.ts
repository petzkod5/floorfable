import type { Pool } from "../database.ts";
import { claimRequestSchema, queueRequestSchema } from "../model-contract.ts";
import type { Claimed } from "../model-contract.ts";
import { claimJobs } from "../models/jobs.ts";
import type { ClaimedJob } from "../models/jobs.ts";
import { queueModels } from "../models/queue-models.ts";
import type { PrivateStorage } from "../storage.ts";
import { allow } from "./allow.ts";
import { ApiError } from "./api-error.ts";
import { authorize } from "./authorize.ts";
import { workOnJob } from "./model-job.ts";
import { parseBody } from "./parse-body.ts";
import { toSceneSize } from "./present.ts";
import { respond } from "./respond.ts";

export type ModelOptions = { pool: Pool; storage: PrivateStorage; token: string };

type Access = { token: string | null; loopbackOnly: boolean; imageBaseUrl: string; models: ModelOptions | null };

export const MODELS_PATH = "/v1/models/";
const QUEUE_PATH = "/v1/models/queue";

export async function routeModels(request: Request, path: string, access: Access): Promise<Response> {
  const { models, loopbackOnly, imageBaseUrl } = access;
  const token = path === QUEUE_PATH || !models ? access.token : models.token;
  authorize(request, { loopbackOnly, token });
  if (!models) {
    throw new ApiError(404, "Making 3D models is switched off. Set CATALOG_MODEL_TOKEN to switch it on.");
  }
  allow(request, "POST");
  switch (path) {
    case QUEUE_PATH: {
      const wanted = parseBody(await request.text(), queueRequestSchema);
      return respond({ queued: await queueModels(models.pool, wanted) }, 202);
    }
    case "/v1/models/jobs/claim": {
      const { limit } = parseBody(await request.text(), claimRequestSchema);
      const jobs = await claimJobs(models.pool, limit);
      return respond({ jobs: jobs.map((job) => presentJob(job, imageBaseUrl)) });
    }
    default: {
      return respond(await workOnJob(request, path, models));
    }
  }
}

function presentJob(job: ClaimedJob, imageBaseUrl: string): Claimed["jobs"][number] {
  const { id, token, expiresAt, productId, mounting, pictureKey, published, handedIn } = job;
  return {
    id,
    token,
    expiresAt: expiresAt.toISOString(),
    product: { id: productId, title: published.title, category: published.category, mounting },
    pictureUrl: `${imageBaseUrl}/${pictureKey}`,
    sizes: published.variants
      .filter(({ active }) => active)
      .map((variant) => ({ variantId: variant.id, sceneSize: toSceneSize(variant) })),
    handedIn,
  };
}
