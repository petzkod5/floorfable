import { boundsOf, distance, middleOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Sketch } from "./sketch.ts";
import { findStairFault, gapToPath } from "./stair-faults.ts";

export const STAIR_SHAPES = ["straight", "L", "U"] as const;
export type StairShape = (typeof STAIR_SHAPES)[number];
type Floors = { below: Sketch; above: Sketch };
type Place = { start: Spot; way: Spot; side: 1 | -1 };

export const STAIR_WIDTH = 1;
const LEGS: Record<StairShape, [number, number, number]> = {
  straight: [3.8, 0, 0],
  L: [2.2, 1.6, 0],
  U: [1.9, 1.1, 1.9],
};
const LOOK_EVERY = 0.2;
const FROM_DOOR = 1.1;
const SAME_SPOT = 0.01;
const WAYS: Spot[] = [
  { x: 0, z: -1 },
  { x: 0, z: 1 },
  { x: 1, z: 0 },
  { x: -1, z: 0 },
];

export function stairPath(shape: StairShape, { start, way, side }: Place): Spot[] {
  const [ahead, across, back] = LEGS[shape];
  const turn = away(start, way, ahead);
  const aside = away(turn, { x: -way.z * side, z: way.x * side }, across);
  const end = away(aside, way, -back);
  return [start, turn, aside, end].filter(
    (spot, index, path) => index === 0 || distance(spot, path[index - 1] ?? spot) > SAME_SPOT,
  );
}

export function findStairPlace(shape: StairShape, corners: Spot[], floors: Floors): Spot[] | null {
  const fitting = placesIn(corners)
    .map((place) => stairPath(shape, place))
    .filter((path) => findStairFault({ path, width: STAIR_WIDTH }, floors) === null);
  return fitting.find((path) => isClearOfDoors(path, floors)) ?? fitting[0] ?? null;
}

function placesIn(corners: Spot[]): Place[] {
  const { left, right, top, bottom } = boundsOf(corners);
  const [columns, rows] = [Math.floor((right - left) / LOOK_EVERY), Math.floor((bottom - top) / LOOK_EVERY)];
  const starts = Array.from({ length: columns }, (_, column) =>
    Array.from({ length: rows }, (_row, row) => ({
      x: left + (column + 0.5) * LOOK_EVERY,
      z: top + (row + 0.5) * LOOK_EVERY,
    })),
  ).flat();
  const sides = [1, -1] as const;
  return WAYS.flatMap((way) => sides.flatMap((side) => starts.map((start) => ({ start, way, side }))));
}

function isClearOfDoors(path: Spot[], { below, above }: Floors): boolean {
  return [...below.openings, ...above.openings]
    .filter(({ kind }) => kind !== "window")
    .every((opening) => gapToPath(middleOf(opening), path) > FROM_DOOR);
}
