import { boundsOf } from "../plan/geometry.ts";
import type { Sketch } from "./sketch.ts";

const FEWEST_WALLS = 3;
const LONGEST_SIDE = 200;

export function findLimit({ walls, rooms }: Sketch): string | null {
  if (walls.length < FEWEST_WALLS) {
    return `That would leave no home. A floor needs at least ${FEWEST_WALLS} walls.`;
  }
  const spots = [...walls.flatMap(({ start, end }) => [start, end]), ...rooms.flatMap(({ corners }) => corners)];
  const { left, right, top, bottom } = boundsOf(spots);
  return Math.max(right - left, bottom - top) > LONGEST_SIDE
    ? `A home is at most ${LONGEST_SIDE} m long. That would make it longer.`
    : null;
}
