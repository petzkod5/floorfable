import { z } from "zod";

import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";

const MOST_COATS = 2000;
const SAME_WALL = 0.03;

const coatSchema = z.object({
  x: z.number(),
  z: z.number(),
  color: z
    .string()
    .regex(/^#[\da-f]{6}$/u)
    .nullable(),
});

export const coatsSchema = z.array(coatSchema).max(MOST_COATS);

export type Coat = z.infer<typeof coatSchema>;
export type PaintColor = Coat["color"];

export function colorAt(coats: Coat[], spot: Spot): PaintColor {
  return coats.findLast((coat) => distance(coat, spot) < SAME_WALL)?.color ?? null;
}

export function addCoat(coats: Coat[], coat: Coat): Coat[] {
  return colorAt(coats, coat) === coat.color ? coats : [...coats, coat];
}

export function visibleCoats(coats: Coat[]): Coat[] {
  return coats.filter(
    (coat, index) => coat.color !== null && !coats.slice(index + 1).some((later) => distance(coat, later) < SAME_WALL),
  );
}
