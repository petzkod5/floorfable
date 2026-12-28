import { z } from "zod";

export const triple = z.tuple([z.number(), z.number(), z.number()]);

export const surfaceSchema = z.object({
  facing: triple,
  spacing: z.number().positive(),
  reach: z.union([z.number(), z.literal(Infinity)]),
  isSolid: z.boolean(),
  blocksLight: z.boolean(),
  isAlwaysLit: z.boolean(),
});

export const lampSchema = z.object({ at: triple, radius: z.number().positive(), strength: z.number().positive() });

export const chartSchema = z.object({
  start: triple,
  across: triple,
  up: triple,
  facing: triple,
  columns: z.int().positive(),
  rows: z.int().positive(),
  stepAcross: z.number().positive(),
  stepUp: z.number().positive(),
  left: z.int().nonnegative(),
  top: z.int().nonnegative(),
});

export type Triple = z.infer<typeof triple>;
export type Surface = z.infer<typeof surfaceSchema>;
export type PlacedLamp = z.infer<typeof lampSchema>;
export type Chart = z.infer<typeof chartSchema>;

export const ATLAS_SIZE = 256;
export const SPOTS = ATLAS_SIZE ** 2;
export const SKY_AROUND = 8;
export const SKY_UPWARD = 4;
export const SKY_PARTS = SKY_AROUND * SKY_UPWARD * 2;
export const FIRST_SKY = SPOTS - SKY_PARTS;
export const ROWS_FOR_CHARTS = ATLAS_SIZE - 1;

export function spotIn({ left, top }: Pick<Chart, "left" | "top">, column: number, row: number): number {
  return (top + row) * ATLAS_SIZE + left + column;
}

export function dot(first: Triple, second: Triple): number {
  return first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
}

export function isSamePlace(one: Triple, other: Triple): boolean {
  return one[0] === other[0] && one[1] === other[1] && one[2] === other[2];
}

export function cross(first: Triple, second: Triple): Triple {
  return [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ];
}

export function along(from: Triple, direction: Triple, distance: number): Triple {
  return [from[0] + direction[0] * distance, from[1] + direction[1] * distance, from[2] + direction[2] * distance];
}

export function unit(vector: Triple): Triple {
  const length = Math.hypot(...vector);
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}
