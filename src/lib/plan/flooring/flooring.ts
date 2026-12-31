import { z } from "zod";

import { MOST_CORNERS } from "../../draw/outlines.ts";
import { centroidOf, distance } from "../geometry.ts";
import type { Room } from "../model.ts";

export const FLOOR_MATERIALS = ["wood", "tile", "concrete", "carpet"] as const;

export const MOST_AREAS = 100;
export const LONGEST_AREA_ID = 64;

const MOST_FLOORS_LAID = 2000;
const SAME_PLACE = 0.03;
const FARTHEST = 10_000;

const roomFloorSchema = z.object({
  x: z.number(),
  z: z.number(),
  storey: z.int(),
  material: z.enum(FLOOR_MATERIALS),
  color: z.string().regex(/^#[\da-f]{6}$/u),
});

const placeSchema = z.number().min(-FARTHEST).max(FARTHEST);
const floorAreaSchema = roomFloorSchema.omit({ x: true, z: true }).extend({
  id: z.string().min(1).max(LONGEST_AREA_ID),
  corners: z
    .array(z.object({ x: placeSchema, z: placeSchema }))
    .min(3)
    .max(MOST_CORNERS),
});

export const flooringSchema = z
  .array(z.union([floorAreaSchema, roomFloorSchema]))
  .max(MOST_FLOORS_LAID)
  .refine((flooring) => areasIn(flooring).length <= MOST_AREAS, `A home has at most ${MOST_AREAS} areas of flooring.`)
  .refine((flooring) => {
    const ids = areasIn(flooring).map(({ id }) => id);
    return new Set(ids).size === ids.length;
  }, "Two areas of flooring have the same id.");

export type FloorOfRoom = z.infer<typeof roomFloorSchema>;
export type FloorArea = z.infer<typeof floorAreaSchema>;
export type LaidFloor = FloorOfRoom | FloorArea;
export type FloorMaterial = LaidFloor["material"];
export type Finish = Pick<LaidFloor, "material" | "color">;
export type FloorPlace = Pick<FloorOfRoom, "x" | "z" | "storey">;

export function isArea(laid: LaidFloor): laid is FloorArea {
  return "corners" in laid;
}

export function roomFloorsIn(flooring: LaidFloor[]): FloorOfRoom[] {
  return flooring.flatMap((laid) => (isArea(laid) ? [] : [laid]));
}

export function areasIn(flooring: LaidFloor[]): FloorArea[] {
  return flooring.filter((laid) => isArea(laid));
}

export function floorPlaceOf({ corners }: Pick<Room, "corners">, storey: number): FloorPlace {
  return { ...centroidOf(corners), storey };
}

export function finishAt(flooring: LaidFloor[], place: FloorPlace): Finish | null {
  const laid = flooring.find((one) => !isArea(one) && isSamePlace(one, place));
  return laid ? { material: laid.material, color: laid.color } : null;
}

export function isSameFinish(first: Finish | null, second: Finish | null): boolean {
  return first?.material === second?.material && first?.color === second?.color;
}

export function layFloor(flooring: LaidFloor[], place: FloorPlace, finish: Finish | null): LaidFloor[] {
  if (isSameFinish(finishAt(flooring, place), finish)) {
    return flooring;
  }
  const others = flooring.filter((one) => isArea(one) || !isSamePlace(one, place));
  return finish ? [...others, { ...place, ...finish }] : others;
}

export function haveSameFlooring(first: LaidFloor[], second: LaidFloor[]): boolean {
  return (
    first === second ||
    (first.length === second.length &&
      haveSameAreas(first, second) &&
      first.every((laid) => isArea(laid) || isSameFinish(finishAt(second, laid), laid)))
  );
}

export function isSameArea(first: FloorArea | undefined, second: FloorArea | undefined): boolean {
  return first === second || (first !== undefined && second !== undefined && writeArea(first) === writeArea(second));
}

function haveSameAreas(first: LaidFloor[], second: LaidFloor[]): boolean {
  const [before, after] = [areasIn(first), areasIn(second)];
  return before.length === after.length && before.every((area, index) => isSameArea(area, after[index]));
}

function writeArea({ id, storey, corners, material, color }: FloorArea): string {
  return JSON.stringify([id, storey, material, color, ...corners.map(({ x, z: down }) => [x, down])]);
}

function isSamePlace(first: FloorPlace, second: FloorPlace): boolean {
  return first.storey === second.storey && distance(first, second) < SAME_PLACE;
}
