import { z } from "zod";

import { designProblemSchema } from "../../lib/design/design.ts";
import { idSchema } from "../../lib/id.ts";
import { readingProblemSchema } from "../../lib/readings.ts";

export const PARTS_OF_A_FABLE = [
  "name",
  "floors",
  "plan",
  "furniture",
  "roof",
  "paint",
  "flooring",
  "sun",
  "units",
] as const;

const countSchema = z.int().min(0);
const secondsSchema = z.number().min(0);

export const usageSchema = z.discriminatedUnion("name", [
  z.strictObject({ name: z.enum(["visited", "stores-browsed", "fable-opened", "fable-deleted"]) }),
  z.strictObject({
    name: z.literal("reading-started"),
    reading: idSchema,
    kind: z.enum(["search", "home", "again"]),
    pagesOrFloors: countSchema,
  }),
  z.strictObject({
    name: z.literal("reading-ended"),
    reading: idSchema,
    position: countSchema,
    kind: z.enum(["search", "floor", "again"]),
    result: z.enum(["done", "failed", "cancelled"]),
    problem: readingProblemSchema.nullable(),
    whichAnswer: z.enum(["new", "first", "saved", "late"]).nullable(),
    neededSecondLook: z.boolean(),
    seconds: z.strictObject({ waited: secondsSchema, prepared: secondsSchema, asked: secondsSchema }).nullable(),
  }),
  z.strictObject({
    name: z.literal("fable-saved"),
    from: z.enum(["reading", "sample", "duplicate", "drawn"]),
    floors: countSchema,
    readings: z.array(idSchema),
  }),
  z.strictObject({
    name: z.literal("fable-edited"),
    changed: z.array(z.enum(PARTS_OF_A_FABLE)),
    saves: countSchema,
    products: countSchema,
  }),
  z.strictObject({
    name: z.literal("design-ended"),
    result: z.enum(["done", "failed", "cancelled"]),
    problem: designProblemSchema.nullable(),
    seconds: secondsSchema.nullable(),
  }),
]);

export type Use = z.infer<typeof usageSchema>;
export type PartOfAFable = (typeof PARTS_OF_A_FABLE)[number];
export type WhichAnswer = NonNullable<Extract<Use, { name: "reading-ended" }>["whichAnswer"]>;
