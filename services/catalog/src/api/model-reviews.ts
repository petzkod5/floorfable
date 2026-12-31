import type { Pool } from "../database.ts";
import { listReviews } from "../models/list-reviews.ts";
import type { EndedJob } from "../models/list-reviews.ts";
import { readDraftFile } from "../models/read-draft-file.ts";
import type { DraftFile } from "../models/read-draft-file.ts";
import { ReviewRefusedError } from "../models/review-refused-error.ts";
import { saveReview } from "../models/save-review.ts";
import { reviewRequestSchema } from "../review-contract.ts";
import type { Reviews } from "../review-contract.ts";
import type { PrivateStorage } from "../storage.ts";
import { allow } from "./allow.ts";
import { ApiError } from "./api-error.ts";
import { parseBody } from "./parse-body.ts";
import { presentWork } from "./present-job.ts";
import { respond } from "./respond.ts";

type Archive = { pool: Pool; storage: PrivateStorage; imageBaseUrl: string };

const LIST_PATH = "/v1/models/reviews";
const REVIEW_PATH = /^\/v1\/models\/reviews\/(?<job>\d{1,18})$/u;
const SHAPE_PATH = /^\/v1\/models\/drafts\/(?<draft>\d{1,18})\/shape$/u;
const TEXTURE_PATH = /^\/v1\/models\/drafts\/(?<draft>\d{1,18})\/texture$/u;
const FILE_TYPES: Record<DraftFile, string> = { shape: "model/gltf-binary", texture: "image/webp" };

export async function routeReviews(request: Request, path: string, archive: Archive): Promise<Response> {
  if (path === LIST_PATH) {
    allow(request, "GET");
    return respond(await describeReviews(archive));
  }
  const job = REVIEW_PATH.exec(path)?.groups?.job;
  if (job !== undefined) {
    allow(request, "POST");
    return review(request, job, archive);
  }
  allow(request, "GET");
  const [shapeOf, textureOf] = [SHAPE_PATH, TEXTURE_PATH].map((pattern) => pattern.exec(path)?.groups?.draft);
  if (shapeOf !== undefined) {
    return sendFile(shapeOf, "shape", archive);
  }
  if (textureOf !== undefined) {
    return sendFile(textureOf, "texture", archive);
  }
  throw new ApiError(404, "Not found.");
}

async function describeReviews({ pool, imageBaseUrl }: Archive): Promise<Reviews> {
  const { waiting, failed } = await listReviews(pool);
  return {
    waiting: { total: waiting.total, items: waiting.items.map((job) => presentEnded(job, imageBaseUrl)) },
    failed: {
      total: failed.total,
      items: failed.items.map((job) => ({
        ...presentEnded(job, imageBaseUrl),
        reason: job.error ?? "",
        attempts: job.attempts,
      })),
    },
  };
}

function presentEnded(job: EndedJob, imageBaseUrl: string): Reviews["waiting"]["items"][number] {
  const { product, pictureUrl, sizes } = presentWork(job, imageBaseUrl);
  const { id, placed, endedAt, drafts, published } = job;
  return {
    job: id,
    product: { ...product, url: published.url },
    isPlaced: placed,
    pictureUrl,
    sizes,
    endedAt: endedAt.toISOString(),
    drafts,
  };
}

async function review(request: Request, job: string, { pool }: Archive): Promise<Response> {
  const wanted = parseBody(await request.text(), reviewRequestSchema);
  try {
    await saveReview(pool, job, wanted);
    return respond({ ok: true });
  } catch (error) {
    throw error instanceof ReviewRefusedError ? new ApiError(409, error.message) : error;
  }
}

async function sendFile(draft: string, file: DraftFile, archive: Archive): Promise<Response> {
  const bytes = await readDraftFile(archive, draft, file);
  if (bytes === null) {
    throw new ApiError(404, "There is no such file.");
  }
  return new Response(new Uint8Array(bytes), {
    headers: { "content-type": FILE_TYPES[file], "cache-control": "private, no-store" },
  });
}
