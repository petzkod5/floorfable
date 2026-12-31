import type { Pool } from "../database.ts";
import { claimRequestSchema, queueRequestSchema } from "../model-contract.ts";
import { claimJobs } from "../models/jobs.ts";
import { queueModels } from "../models/queue-models.ts";
import type { PrivateStorage } from "../storage.ts";
import { allow } from "./allow.ts";
import { ApiError } from "./api-error.ts";
import { authorize } from "./authorize.ts";
import { workOnJob } from "./model-job.ts";
import { routeReviews } from "./model-reviews.ts";
import { parseBody } from "./parse-body.ts";
import { presentJob } from "./present-job.ts";
import { respond } from "./respond.ts";

export type ModelOptions = { pool: Pool; storage: PrivateStorage; token: string };

type Access = { token: string | null; loopbackOnly: boolean; imageBaseUrl: string; models: ModelOptions | null };

export const MODELS_PATH = "/v1/models/";
const JOBS_PATH = "/v1/models/jobs/";

export async function routeModels(request: Request, path: string, access: Access): Promise<Response> {
  const { models, loopbackOnly, imageBaseUrl } = access;
  const isForWorker = path.startsWith(JOBS_PATH);
  authorize(request, { loopbackOnly, token: isForWorker && models ? models.token : access.token });
  if (!models) {
    throw new ApiError(404, "Making 3D models is switched off. Set CATALOG_MODEL_TOKEN to switch it on.");
  }
  if (isForWorker) {
    return routeJobs(request, path, { ...models, imageBaseUrl });
  }
  if (path === "/v1/models/queue") {
    allow(request, "POST");
    const wanted = parseBody(await request.text(), queueRequestSchema);
    return respond({ queued: await queueModels(models.pool, wanted) }, 202);
  }
  return routeReviews(request, path, { ...models, imageBaseUrl });
}

async function routeJobs(
  request: Request,
  path: string,
  workshop: ModelOptions & { imageBaseUrl: string },
): Promise<Response> {
  allow(request, "POST");
  if (path === "/v1/models/jobs/claim") {
    const { limit } = parseBody(await request.text(), claimRequestSchema);
    const jobs = await claimJobs(workshop.pool, limit);
    return respond({ jobs: jobs.map((job) => presentJob(job, workshop.imageBaseUrl)) });
  }
  return respond(await workOnJob(request, path, workshop));
}
