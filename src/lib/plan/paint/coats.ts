import { z } from "zod";

import { distance } from "../geometry.ts";

const MOST_COATS = 2000;
const SAME_PLACE = 0.03;

const paintSpotSchema = z.object({
  x: z.number(),
  z: z.number(),
  storey: z.int().optional(),
  part: z.enum(["wall", "frame", "ceiling", "door"]).default("wall"),
});
const coatSchema = paintSpotSchema.extend({
  color: z
    .string()
    .regex(/^#[\da-f]{6}$/u)
    .nullable(),
});

export const coatsSchema = z.array(coatSchema).max(MOST_COATS);

export type PaintSpot = z.infer<typeof paintSpotSchema>;
export type PaintTarget = { at: PaintSpot; name: string };
export type Coat = z.infer<typeof coatSchema>;
export type PaintColor = Coat["color"];

export function isSameSpot(first: PaintSpot, second: PaintSpot): boolean {
  const isOnSameFloor = (first.storey ?? 0) === (second.storey ?? 0);
  return isOnSameFloor && first.part === second.part && distance(first, second) < SAME_PLACE;
}

export function colorAt(coats: Coat[], spot: PaintSpot): PaintColor {
  return coats.findLast((coat) => isSameSpot(coat, spot))?.color ?? null;
}

export function onStorey<Target extends PaintTarget>(target: Target, storey: number): Target {
  return { ...target, at: { ...target.at, storey } };
}

export function addCoat(coats: Coat[], coat: Coat): Coat[] {
  return colorAt(coats, coat) === coat.color ? coats : [...coats, coat];
}

export function visibleCoats(coats: Coat[]): Coat[] {
  return coats.filter(
    (coat, index) => coat.color !== null && !coats.slice(index + 1).some((later) => isSameSpot(coat, later)),
  );
}
