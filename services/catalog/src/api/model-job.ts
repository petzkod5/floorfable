import type { Pool } from "../database.ts";
import { failRequestSchema, heldRequestSchema } from "../model-contract.ts";
import { BadDraftError } from "../models/bad-draft-error.ts";
import { JobLostError } from "../models/job-lost-error.ts";
import { failJob, finishJob, releaseJob, renewJob } from "../models/jobs.ts";
import { saveDraft } from "../models/save-draft.ts";
import type { PrivateStorage } from "../storage.ts";
import { ApiError } from "./api-error.ts";
import { parseBody } from "./parse-body.ts";
import { readDraft } from "./read-draft.ts";

type Workshop = { pool: Pool; storage: PrivateStorage };
type Step = (request: Request, id: string, workshop: Workshop) => Promise<{ expiresAt: string } | { ok: true }>;

const JOB_PATH = /^\/v1\/models\/jobs\/(?<id>\d{1,18})\/(?<step>[a-z]+)$/u;
const DONE = { ok: true } as const;

const STEPS: ReadonlyMap<string, Step> = new Map<string, Step>([
  ["renew", renew],
  ["drafts", handIn],
  ["finish", finish],
  ["fail", fail],
  ["release", release],
]);

export async function workOnJob(request: Request, path: string, workshop: Workshop): ReturnType<Step> {
  const { id, step = "" } = JOB_PATH.exec(path)?.groups ?? {};
  const take = STEPS.get(step);
  if (id === undefined || !take) {
    throw new ApiError(404, "Not found.");
  }
  try {
    return await take(request, id, workshop);
  } catch (error) {
    throw asApiError(error);
  }
}

async function renew(request: Request, id: string, { pool }: Workshop): Promise<{ expiresAt: string }> {
  const { token } = parseBody(await request.text(), heldRequestSchema);
  const expiresAt = await renewJob(pool, { id, token });
  return { expiresAt: expiresAt.toISOString() };
}

async function handIn(request: Request, id: string, workshop: Workshop): Promise<typeof DONE> {
  const { token, draft } = await readDraft(request);
  await saveDraft(workshop, { id, token }, draft);
  return DONE;
}

async function finish(request: Request, id: string, { pool }: Workshop): Promise<typeof DONE> {
  const { token } = parseBody(await request.text(), heldRequestSchema);
  if (!(await finishJob(pool, { id, token }))) {
    throw new ApiError(409, "Hand in a result with files first, or report a failure.");
  }
  return DONE;
}

async function fail(request: Request, id: string, { pool }: Workshop): Promise<typeof DONE> {
  const { token, reason } = parseBody(await request.text(), failRequestSchema);
  await failJob(pool, { id, token }, reason);
  return DONE;
}

async function release(request: Request, id: string, { pool }: Workshop): Promise<typeof DONE> {
  const { token } = parseBody(await request.text(), heldRequestSchema);
  await releaseJob(pool, { id, token });
  return DONE;
}

function asApiError(error: unknown): unknown {
  if (error instanceof JobLostError) {
    return new ApiError(409, error.message);
  }
  return error instanceof BadDraftError ? new ApiError(422, error.message) : error;
}
