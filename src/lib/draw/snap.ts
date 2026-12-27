import type { Spot } from "../plan/geometry.ts";
import type { Sketch } from "./sketch.ts";

export type Snapping = { across: number[]; down: number[]; step: number };

const REACH = 0.25;

export function snappingTo({ walls, rooms }: Pick<Sketch, "walls" | "rooms">, step: number): Snapping {
  const spots = [...walls.flatMap(({ start, end }) => [start, end]), ...rooms.flatMap(({ corners }) => corners)];
  return { across: spots.map(({ x }) => x), down: spots.map(({ z }) => z), step };
}

export function snapSpot({ x, z }: Spot, { across, down, step }: Snapping): Spot {
  return { x: x + shiftTo([x], across, step), z: z + shiftTo([z], down, step) };
}

export function snapShift(corners: Spot[], by: Spot, { across, down, step }: Snapping): Spot {
  const [columns, rows] = [corners.map(({ x }) => x + by.x), corners.map(({ z }) => z + by.z)];
  return {
    x: by.x + (nearestShift(columns, across) ?? toStep(by.x, step)),
    z: by.z + (nearestShift(rows, down) ?? toStep(by.z, step)),
  };
}

function shiftTo(places: number[], lines: number[], step: number): number {
  return nearestShift(places, lines) ?? toStep(places[0] ?? 0, step);
}

function nearestShift(places: number[], lines: number[]): number | undefined {
  return places
    .flatMap((place) => lines.map((line) => line - place))
    .filter((shift) => Math.abs(shift) < REACH)
    .toSorted((first, second) => Math.abs(first) - Math.abs(second))
    .at(0);
}

function toStep(value: number, step: number): number {
  return Math.round(value / step) * step - value;
}
