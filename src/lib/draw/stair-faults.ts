import { overlaps } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { isInside, middleOf, spotBetween } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import type { Stair } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import type { Sketch } from "./sketch.ts";
import { gapToLine, lengthOf } from "./spans.ts";

type Flight = Pick<Stair, "path" | "width">;
type Floors = { below: Sketch; above: Sketch };

const SHORTEST_LEG = 0.3;
const SHORTEST_STAIRS = 2.6;
const LONGEST_STAIRS = 12;
const LANDING = 0.6;
const LOOK_EVERY = 0.2;
const SPARE = 0.1;

export function findStairFault({ path, width }: Flight, { below, above }: Floors): string | null {
  const legs = legsOf(path);
  const [first, last] = [legs.at(0), legs.at(-1)];
  const length = legs.reduce((sum, leg) => sum + lengthOf(leg), 0);
  if (!first || !last || legs.some((leg) => lengthOf(leg) < SHORTEST_LEG)) {
    return `Keep the spots along the stairs at least ${SHORTEST_LEG} m apart.`;
  }
  if (length < SHORTEST_STAIRS || length > LONGEST_STAIRS) {
    return `Those stairs would be ${length.toFixed(1)} m long. Make them between ${SHORTEST_STAIRS} and ${LONGEST_STAIRS} m, best about 3.8 m.`;
  }
  const start = { start: away(first.start, wayOf(first), -LANDING), end: first.start };
  const end = { start: last.end, end: away(last.end, wayOf(last), LANDING) };
  return (
    findFaultBelow([start, ...legs], width, below) ??
    (isIndoors(end, above)
      ? null
      : `There's no room on the upper floor for ${LANDING} m of floor after the last step.`) ??
    ([...legs, end].some((leg) => hitsWall(leg, width, above))
      ? "Those stairs would come up through a wall of the upper floor."
      : null)
  );
}

export function gapToPath(spot: Spot, path: Spot[]): number {
  return Math.min(...legsOf(path).map((leg) => gapToLine(leg, spot)));
}

function findFaultBelow(legs: Segment[], width: number, below: Sketch): string | null {
  if (!legs.every((leg) => isIndoors(leg, below))) {
    return `Those stairs, with ${LANDING} m of floor before the first step, don't fit in the rooms of the lower floor.`;
  }
  return legs.some((leg) => hitsWall(leg, width, below))
    ? "Those stairs would run through a wall of the lower floor."
    : null;
}

function legsOf(path: Spot[]): Segment[] {
  return path.slice(1).map((end, index) => ({ start: path[index] ?? end, end }));
}

function wayOf(leg: Segment): Spot {
  const length = lengthOf(leg);
  return { x: (leg.end.x - leg.start.x) / length, z: (leg.end.z - leg.start.z) / length };
}

function isIndoors(leg: Segment, { rooms }: Sketch): boolean {
  const looks = Math.ceil(lengthOf(leg) / LOOK_EVERY);
  const spots = Array.from({ length: looks }, (_, look) => spotBetween(leg.start, leg.end, (look + 0.5) / looks));
  const indoors = rooms.filter(({ kind }) => kind !== "outdoor");
  return spots.every((spot) => indoors.some(({ corners }) => isInside(spot, corners)));
}

function hitsWall(leg: Segment, width: number, { walls }: Sketch): boolean {
  const box = boxAlong(leg, width - SPARE);
  return walls.some((wall) => overlaps(box, boxAlong(wall, 0)));
}

function boxAlong(line: Segment, depth: number): Box {
  return { at: middleOf(line), along: wayOf(line), width: lengthOf(line), depth };
}
