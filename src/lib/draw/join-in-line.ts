import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { haveSameChoices } from "./by-hand.ts";
import type { DrawnWall } from "./sketch.ts";
import { alongLine, areParallel, besideLine, lengthOf, spotAlong } from "./spans.ts";

const TOUCHING = 0.02;
const SAME_THICKNESS = 0.005;

export function joinInLine(walls: DrawnWall[]): DrawnWall[] {
  const joined: DrawnWall[] = [];
  for (const wall of walls) {
    joined.push(takeInto(wall, joined));
  }
  return joined;
}

function takeInto(wall: DrawnWall, joined: DrawnWall[]): DrawnWall {
  const index = joined.findIndex((other) => carriesOn(other, wall));
  const [neighbour] = index === -1 ? [] : joined.splice(index, 1);
  return neighbour ? takeInto(joinTwo(neighbour, wall), joined) : wall;
}

function carriesOn(first: DrawnWall, second: DrawnWall): boolean {
  const isAlike =
    first.exterior === second.exterior &&
    Math.abs(first.thickness - second.thickness) < SAME_THICKNESS &&
    haveSameChoices(first, second);
  return (
    isAlike &&
    areParallel(first, second) &&
    endsOf(second).every((end) => Math.abs(besideLine(first, end)) < TOUCHING) &&
    endsOf(first).some((end) => endsOf(second).some((other) => distance(end, other) < TOUCHING))
  );
}

function joinTwo(first: DrawnWall, second: DrawnWall): DrawnWall {
  const reach = endsOf(second).map((end) => alongLine(first, end));
  const from = Math.min(0, ...reach);
  const to = Math.max(lengthOf(first), ...reach);
  return { ...first, start: spotAlong(first, from), end: spotAlong(first, to) };
}

function endsOf({ start, end }: DrawnWall): Spot[] {
  return [start, end];
}
