import { z } from "zod";

const idSchema = z.string().regex(/^\d{1,18}$/u);

const MOST_GLASS_CHARACTERS = 3400;

const productShown = {
  job: idSchema,
  title: z.string(),
  store: z.string(),
  address: z.url({ protocol: /^https?$/u }).nullable(),
  picture: z.string(),
  isPlaced: z.boolean(),
};

const modelDraftSchema = z.object({
  id: idSchema,
  generator: z.string(),
  version: z.string(),
  problems: z.array(z.string()),
  hasFiles: z.boolean(),
});

const modelReviewSchema = z.object({
  ...productShown,
  size: z.object({ width: z.number(), height: z.number(), depth: z.number() }).nullable(),
  drafts: z.array(modelDraftSchema),
});

const failedModelSchema = z.object({
  ...productShown,
  reason: z.string(),
  attempts: z.number(),
  failedAt: z.number(),
});

export const modelReviewsReplySchema = z.object({
  waiting: z.object({ total: z.number(), items: z.array(modelReviewSchema) }),
  failed: z.object({ total: z.number(), items: z.array(failedModelSchema) }),
});

export const modelChoiceSchema = z.discriminatedUnion("choice", [
  z.object({
    choice: z.literal("picked"),
    job: idSchema,
    draft: idSchema,
    quarterTurns: z.number().int().min(0).max(3),
    glass: z.base64().min(1).max(MOST_GLASS_CHARACTERS).optional(),
  }),
  z.object({ choice: z.literal("neither"), job: idSchema }),
  z.object({ choice: z.literal("again"), job: idSchema }),
]);

export const draftFileSchema = z.object({ draft: idSchema, file: z.enum(["shape", "texture"]) });

export type ModelDraft = z.infer<typeof modelDraftSchema>;
export type ModelReview = z.infer<typeof modelReviewSchema>;
export type FailedModel = z.infer<typeof failedModelSchema>;
export type ModelReviewsReply = z.infer<typeof modelReviewsReplySchema>;
export type ModelChoice = z.infer<typeof modelChoiceSchema>;
export type DraftFile = z.infer<typeof draftFileSchema>;
