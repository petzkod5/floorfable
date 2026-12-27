import { z } from "zod";

import { readingProblemSchema } from "./readings.ts";

export const usagePeriodSchema = z.enum(["4-weeks", "12-weeks", "52-weeks", "this-month", "last-month", "all"]);
export const featureSchema = z.enum([
  "plan-search",
  "plan-reading",
  "second-look",
  "read-again",
  "design",
  "assistant",
]);
export const useNameSchema = z.enum([
  "visited",
  "reading-started",
  "reading-ended",
  "fable-saved",
  "fable-opened",
  "fable-edited",
  "fable-deleted",
  "stores-browsed",
  "design-ended",
]);

const countSchema = z.int().min(0);
const spanSchema = z.object({ from: z.number(), to: z.number() });

const spendingSchema = z.object({
  dollars: z.number(),
  calls: countSchema,
  failed: countSchema,
  cancelled: countSchema,
  underWay: countSchema,
  withoutPrice: countSchema,
});

const costsSchema = z.object({
  shown: spendingSchema,
  leftOut: spendingSchema.pick({ dollars: true, withoutPrice: true }),
  forPlans: spendingSchema,
  homesRead: countSchema,
  parts: z.array(
    z.object({
      feature: featureSchema.nullable(),
      model: z.string(),
      total: spendingSchema,
      bySpan: z.array(spendingSchema),
    }),
  ),
});

const amountSchema = z.object({ people: countSchema.nullable(), times: countSchema });
const useSchema = z.object({ name: useNameSchema, total: amountSchema, bySpan: z.array(amountSchema) });

const newcomersSchema = z.object({
  joined: countSchema,
  started: countSchema,
  gotFloor: countSchema,
  saved: countSchema,
  edited: countSchema,
  cameBack: countSchema,
});

const endedSchema = z.object({
  kind: z.enum(["search", "floor", "again"]),
  done: countSchema,
  failed: countSchema,
  cancelled: countSchema,
  secondLooks: countSchema,
  savedAnswers: countSchema,
  halfWithin: z.number().nullable(),
  mostWithin: z.number().nullable(),
});

const readingsSchema = z.object({
  ended: z.array(endedSchema),
  problems: z.array(z.object({ problem: readingProblemSchema, times: countSchema })),
});

export const usageReplySchema = z.object({
  period: usagePeriodSchema,
  leavesOutAdmins: z.boolean(),
  spans: z.array(spanSchema).min(1),
  recordedSince: z.number().nullable(),
  completeSince: z.number().nullable(),
  costs: costsSchema,
  uses: z.array(useSchema),
  newcomers: newcomersSchema,
  readings: readingsSchema,
  storedBytes: z.number(),
});

export type UsagePeriod = z.infer<typeof usagePeriodSchema>;
export type Feature = z.infer<typeof featureSchema>;
export type UseName = z.infer<typeof useNameSchema>;
export type Span = z.infer<typeof spanSchema>;
export type Spending = z.infer<typeof spendingSchema>;
export type UsageCosts = z.infer<typeof costsSchema>;
export type Amount = z.infer<typeof amountSchema>;
export type UseCount = z.infer<typeof useSchema>;
export type Newcomers = z.infer<typeof newcomersSchema>;
export type EndedReadings = z.infer<typeof endedSchema>;
export type ReadingQuality = z.infer<typeof readingsSchema>;
export type UsageReply = z.infer<typeof usageReplySchema>;
export type UsageQuestion = Pick<UsageReply, "period" | "leavesOutAdmins">;
