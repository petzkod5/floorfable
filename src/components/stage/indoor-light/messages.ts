import { z } from "zod";

import { chartSchema, lampSchema, surfaceSchema } from "./chart.ts";

const numbers = z.instanceof(Float32Array<ArrayBuffer>);
const spots = z.instanceof(Uint16Array<ArrayBuffer>);
const triple = z.tuple([z.number(), z.number(), z.number()]);

const bytes = z.instanceof(Uint8Array<ArrayBuffer>);

export const tracedSchema = z.object({
  charts: z.array(chartSchema.nullable()),
  places: z.instanceof(Float64Array<ArrayBuffer>),
  right: bytes,
  below: bytes,
  seen: spots,
  lamplit: numbers,
  lampSheet: spots,
  reaches: z.instanceof(Float64Array<ArrayBuffer>),
  views: spots,
});
const shape = {
  corners: numbers,
  surfaceOf: spots,
  surfaces: z.array(surfaceSchema),
  lamps: z.array(lampSchema),
};
const homeSchema = z.object({
  kind: z.literal("home"),
  ...shape,
  traced: tracedSchema.nullable(),
  before: z.object({ shape: z.object(shape), traced: tracedSchema }).nullable(),
  part: z.int().nonnegative(),
  parts: z.int().positive(),
});
const daySchema = z.object({
  kind: z.literal("day"),
  sky: numbers,
  sun: z.object({ toward: triple, color: triple }),
  lamps: triple,
  colors: numbers,
  glows: numbers,
});
const seenSchema = z.object({
  kind: z.literal("seen"),
  part: z.int().nonnegative(),
  seen: spots,
  lamplit: numbers,
  lampSheet: spots,
});
const helpSchema = z.object({ kind: z.literal("help") });
const lightSchema = z.object({
  kind: z.literal("light"),
  light: numbers,
  home: tracedSchema.nullable(),
});

export const orderSchema = z.discriminatedUnion("kind", [homeSchema, daySchema, seenSchema]);
export const answerSchema = z.discriminatedUnion("kind", [seenSchema, helpSchema, lightSchema]);

export type Order = z.infer<typeof orderSchema>;
export type HomeOrder = z.infer<typeof homeSchema>;
export type KnownHome = NonNullable<HomeOrder["before"]>;
export type HomeShape = KnownHome["shape"];
export type DayOrder = z.infer<typeof daySchema>;
export type Answer = z.infer<typeof answerSchema>;
export type Light = z.infer<typeof lightSchema>;
