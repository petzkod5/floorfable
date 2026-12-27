import { distance, edgesOf, middleOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { placeInWall } from "./place-in-wall.ts";
import type { DrawnOpening, DrawnRoom, Sketch } from "./sketch.ts";
import { lengthOf, shadowOn } from "./spans.ts";
import { isOnEdge } from "./walls-around.ts";

const IN_WALL = 0.3;
const SAME_PLACE = 0.05;

export function openingsOf({ corners }: DrawnRoom, { openings }: Sketch): DrawnOpening[] {
  return openings.filter((opening) => edgesOf(corners).some((edge) => isOnEdge(opening, edge)));
}

export function copyOpenings(sketch: Sketch, copied: DrawnOpening[], by: Spot): DrawnOpening[] {
  const openings = [...sketch.openings];
  for (const opening of copied) {
    const at = away(middleOf(opening), by, 1);
    const moved = { ...opening, start: away(opening.start, by, 1), end: away(opening.end, by, 1) };
    const placed = placeInWall({ ...sketch, openings }, { kind: opening.kind, at, width: lengthOf(opening) });
    if (
      placed.refusal === null &&
      distance(middleOf(placed.opening), at) < IN_WALL + SAME_PLACE &&
      !openings.some((other) => shadowOn(other, moved, IN_WALL).length > 0) &&
      (opening.kind !== "window" || isInOuterWall(moved, sketch))
    ) {
      openings.push(placed.opening);
    }
  }
  return openings;
}

export function isInOuterWall(opening: Segment, { walls }: Sketch): boolean {
  return walls.some((wall) => wall.exterior && shadowOn(wall, opening, IN_WALL).length > 0);
}
