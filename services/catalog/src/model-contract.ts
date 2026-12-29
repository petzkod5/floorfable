import { z } from "zod";

import { sceneSizeSchema, textSchema } from "./contract.ts";

export const MAX_TRIANGLES = 20_000;
const MAX_CLAIM = 50;
const name = textSchema.min(1).max(200);
const token = z
  .string()
  .regex(/^\d{1,18}$/u)
  .describe("From the claim. It stops working when the lease runs out.");

export const queueRequestSchema = z.union([
  z
    .object({ products: z.array(name).min(1).max(100) })
    .strict()
    .describe("Products someone placed in a home. They go first."),
  z.object({ category: name, source: name.optional() }).strict(),
  z.object({ source: name }).strict(),
]);
export const queuedSchema = z.object({
  queued: z.number().int().describe("How many were new. Asking again for the same picture adds nothing."),
});

export const claimRequestSchema = z.object({ limit: z.number().int().min(1).max(MAX_CLAIM).default(1) }).strict();
export const jobProductSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string(),
  mounting: z.string(),
});
export const jobSizeSchema = z.object({ variantId: z.string(), sceneSize: sceneSizeSchema });
const jobSchema = z.object({
  id: z.string(),
  token,
  expiresAt: z.iso.datetime(),
  product: jobProductSchema,
  pictureUrl: z.url(),
  sizes: z.array(jobSizeSchema),
  handedIn: z.array(z.string()).describe("Generators whose results an earlier try already handed in."),
  triedSeeds: z
    .array(z.number().int())
    .describe("Seeds of results that someone asked to have made again. Use others, or the results are the same."),
});
export const claimedSchema = z.object({ jobs: z.array(jobSchema) });

export const heldRequestSchema = z.object({ token }).strict();
export const renewedSchema = z.object({ expiresAt: z.iso.datetime() });
export const failRequestSchema = z.object({ token, reason: textSchema.min(1).max(500) }).strict();
export const doneSchema = z.object({ ok: z.literal(true) });

export const draftDetailsSchema = z
  .object({
    token,
    generator: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/u),
    version: name,
    seed: z.number().int(),
    settings: z.record(z.string(), z.json()),
    problems: z.array(name).max(20).describe("What the checks found. Needed when there are no files."),
  })
  .strict();

export type Claimed = z.infer<typeof claimedSchema>;
