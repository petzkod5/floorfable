import { z } from "zod";

import { textSchema } from "./contract.ts";
import { jobProductSchema, jobSizeSchema } from "./model-contract.ts";
import { MAX_TRIANGLES } from "./models/shape/shape.ts";

const id = z.string().regex(/^\d{1,18}$/u);
const TRIANGLES_PER_CHARACTER = 6;
const MOST_GLASS_CHARACTERS = Math.ceil(MAX_TRIANGLES / TRIANGLES_PER_CHARACTER) + 3;
const reviewer = textSchema
  .min(1)
  .max(200)
  .describe("The id of the admin's account. Never a name or an email address.");

const draftSchema = z.object({
  id,
  generator: z.string(),
  version: z.string(),
  seed: z.number().int(),
  problems: z.array(z.string()).describe("What the checks found."),
  hasFiles: z.boolean().describe("Without files there is nothing to see or pick."),
});

const endedJobSchema = z.object({
  job: id,
  product: jobProductSchema.extend({ url: z.string() }),
  isPlaced: z.boolean().describe("Someone placed it in a home. These come first."),
  pictureUrl: z.url(),
  sizes: z.array(jobSizeSchema),
  endedAt: z.iso.datetime(),
  drafts: z.array(draftSchema).describe("In the order of their generators' names."),
});

const failedJobSchema = endedJobSchema.extend({ reason: z.string(), attempts: z.number().int() });

export const reviewsSchema = z.object({
  waiting: z.object({ total: z.number().int(), items: z.array(endedJobSchema) }).describe("Drafts to choose between."),
  failed: z.object({ total: z.number().int(), items: z.array(failedJobSchema) }),
});

export const reviewRequestSchema = z.discriminatedUnion("choice", [
  z
    .object({
      choice: z.literal("picked"),
      draft: id,
      quarterTurns: z
        .number()
        .int()
        .min(0)
        .max(3)
        .describe("Turns of 90 degrees around +y, from +z towards +x, after which the front faces +z."),
      glass: z
        .base64()
        .min(1)
        .max(MOST_GLASS_CHARACTERS)
        .optional()
        .describe(
          "Which triangles are clear glass: one bit for each, in the order of the draft's file, lowest bit first.",
        ),
      reviewer,
    })
    .strict(),
  z.object({ choice: z.literal("neither"), reviewer }).strict(),
  z.object({ choice: z.literal("again"), reviewer }).strict(),
]);

export type Reviews = z.infer<typeof reviewsSchema>;
export type ReviewRequest = z.infer<typeof reviewRequestSchema>;
