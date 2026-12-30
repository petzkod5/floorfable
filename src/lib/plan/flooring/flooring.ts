import { z } from "zod";

import { centroidOf, distance } from "../geometry.ts";
import type { Room } from "../model.ts";

export const FLOOR_MATERIALS = ["wood", "tile", "concrete", "carpet"] as const;

const MOST_FLOORS_LAID = 2000;
const SAME_PLACE = 0.03;

const laidFloorSchema = z.object({
  x: z.number(),
  z: z.number(),
  storey: z.int(),
  material: z.enum(FLOOR_MATERIALS),
  color: z.string().regex(/^#[\da-f]{6}$/u),
});

export const flooringSchema = z.array(laidFloorSchema).max(MOST_FLOORS_LAID);

export type LaidFloor = z.infer<typeof laidFloorSchema>;
export type FloorMaterial = LaidFloor["material"];
export type Finish = Pick<LaidFloor, "material" | "color">;
export type FloorPlace = Pick<LaidFloor, "x" | "z" | "storey">;

export function floorPlaceOf({ corners }: Pick<Room, "corners">, storey: number): FloorPlace {
  return { ...centroidOf(corners), storey };
}

export function finishAt(flooring: LaidFloor[], place: FloorPlace): Finish | null {
  const laid = flooring.find((one) => isSamePlace(one, place));
  return laid ? { material: laid.material, color: laid.color } : null;
}

export function isSameFinish(first: Finish | null, second: Finish | null): boolean {
  return first?.material === second?.material && first?.color === second?.color;
}

export function layFloor(flooring: LaidFloor[], place: FloorPlace, finish: Finish | null): LaidFloor[] {
  if (isSameFinish(finishAt(flooring, place), finish)) {
    return flooring;
  }
  const others = flooring.filter((one) => !isSamePlace(one, place));
  return finish ? [...others, { ...place, ...finish }] : others;
}

export function haveSameFlooring(first: LaidFloor[], second: LaidFloor[]): boolean {
  return (
    first === second ||
    (first.length === second.length && first.every((laid) => isSameFinish(finishAt(second, laid), laid)))
  );
}

function isSamePlace(first: FloorPlace, second: FloorPlace): boolean {
  return first.storey === second.storey && distance(first, second) < SAME_PLACE;
}
