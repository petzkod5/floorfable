import type { z } from "zod";

import {
  claimedSchema,
  claimRequestSchema,
  doneSchema,
  draftDetailsSchema,
  failRequestSchema,
  heldRequestSchema,
  queuedSchema,
  queueRequestSchema,
  renewedSchema,
} from "./model-contract.ts";
import { answer, FAILURES, toSchema } from "./openapi-parts.ts";
import type { Json } from "./openapi-parts.ts";

const LOST = { 409: answer("Error", "The lease ran out, or the job can't take this step.") };
const JOB = [{ name: "id", in: "path", required: true, schema: { type: "string" } }];

export const MODEL_SCHEMAS = {
  Queued: toSchema(queuedSchema),
  Claimed: toSchema(claimedSchema),
  Renewed: toSchema(renewedSchema),
  Done: toSchema(doneSchema),
};

export function describeModels(): Json {
  return {
    "/v1/models/queue": {
      post: {
        summary: "Ask for 3D models of products, or of a category or store",
        requestBody: jsonBody(queueRequestSchema),
        responses: { 202: answer("Queued", "They are lined up."), ...FAILURES },
      },
    },
    "/v1/models/jobs/claim": {
      post: forWorker({
        summary: "Take the next jobs, placed products first",
        requestBody: jsonBody(claimRequestSchema),
        responses: { 200: answer("Claimed", "Your jobs, or none."), ...FAILURES },
      }),
    },
    "/v1/models/jobs/{id}/renew": { post: describeStep("Keep a job for longer", heldRequestSchema, "Renewed") },
    "/v1/models/jobs/{id}/drafts": { post: describeHandIn() },
    "/v1/models/jobs/{id}/finish": { post: describeStep("Say that every result is in", heldRequestSchema) },
    "/v1/models/jobs/{id}/fail": { post: describeStep("Give a job up, to be tried again later", failRequestSchema) },
    "/v1/models/jobs/{id}/release": {
      post: describeStep("Give a job back untouched, without using up a try", heldRequestSchema),
    },
  };
}

function describeStep(summary: string, body: z.ZodType, result = "Done"): Json {
  return forWorker({
    summary,
    parameters: JOB,
    requestBody: jsonBody(body),
    responses: { 200: answer(result, "Done."), ...LOST, ...FAILURES },
  });
}

function describeHandIn(): Json {
  const file = { type: "string", format: "binary" };
  const schema = {
    type: "object",
    properties: { details: toSchema(draftDetailsSchema, "input"), shape: file, texture: file },
    required: ["details"],
  };
  return forWorker({
    summary: "Hand in one generator's result: a .glb without pictures, and its texture as .webp",
    parameters: JOB,
    requestBody: { required: true, content: { "multipart/form-data": { schema } } },
    responses: {
      200: answer("Done", "Kept as a private draft. A second one from the same generator replaces it."),
      413: answer("Error", "The files are over 2 MB together."),
      422: answer("Error", "The files aren't what they should be."),
      ...LOST,
      ...FAILURES,
    },
  });
}

function forWorker(operation: Json): Json {
  return { ...operation, security: [{ modelToken: [] }] };
}

function jsonBody(schema: z.ZodType): Json {
  return { required: true, content: { "application/json": { schema: toSchema(schema, "input") } } };
}
