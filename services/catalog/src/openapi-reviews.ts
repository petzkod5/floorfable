import { answer, FAILURES, toSchema } from "./openapi-parts.ts";
import type { Json } from "./openapi-parts.ts";
import { reviewRequestSchema, reviewsSchema } from "./review-contract.ts";

export const REVIEW_SCHEMAS = { Reviews: toSchema(reviewsSchema) };

export function describeReviews(): Json {
  return {
    "/v1/models/reviews": {
      get: {
        summary: "Products whose models wait for a choice, and those whose models couldn't be made",
        responses: { 200: answer("Reviews", "The first 50 of each, placed products first."), ...FAILURES },
      },
    },
    "/v1/models/reviews/{job}": { post: describeReview() },
    "/v1/models/drafts/{draft}/shape": { get: describeFile("shape", "model/gltf-binary") },
    "/v1/models/drafts/{draft}/texture": { get: describeFile("texture", "image/webp") },
  };
}

function describeReview(): Json {
  return {
    summary: "Pick a model, neither, or have them made again. Only the last is possible for a job that failed",
    parameters: [inPath("job")],
    requestBody: {
      required: true,
      content: { "application/json": { schema: toSchema(reviewRequestSchema, "input") } },
    },
    responses: {
      200: answer("Done", "Saved, now or by the same request before."),
      409: answer("Error", "Someone has already chosen, or the product has changed. Nothing was saved."),
      ...FAILURES,
    },
  };
}

function describeFile(file: string, type: string): Json {
  return {
    summary: `The ${file} of a draft`,
    parameters: [inPath("draft")],
    responses: {
      200: { description: "The file.", content: { [type]: { schema: { type: "string", format: "binary" } } } },
      404: answer("Error", "There is no such file, or its store no longer allows models."),
      ...FAILURES,
    },
  };
}

function inPath(name: string): Json {
  return { name, in: "path", required: true, schema: { type: "string" } };
}
