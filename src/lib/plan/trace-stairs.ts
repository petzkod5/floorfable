import { clamp, distance } from "./geometry.ts";
import type { Spot } from "./geometry.ts";
import { straighten } from "./joins.ts";
import { layOutTurns } from "./lay-out-turns.ts";
import type { Stair } from "./model.ts";
import { isFinitePixel } from "./pixels.ts";
import type { Pixel, RawPlan } from "./schema.ts";

const USUAL_WIDTH = 0.95;
const SHORTEST_FLIGHT = 0.6;
const SAME_SPOT = 0.05;

export function traceStairs(raw: RawPlan, metersPerPixel: number, toSpot: (pixel: Pixel) => Spot): Stair[] {
  return raw.stairs
    .map(({ way, path, width }) => ({
      way,
      path: layOutTurns(squareUp(path.filter((pixel) => isFinitePixel(pixel)).map((pixel) => toSpot(pixel)))),
      width: clamp(width > 0 ? width * metersPerPixel : USUAL_WIDTH, 0.7, 2.5),
    }))
    .filter(({ path }) => lengthOf(path) > SHORTEST_FLIGHT);
}

export function lengthOf(path: Spot[]): number {
  return path.slice(1).reduce((sum, spot, index) => sum + distance(path[index] ?? spot, spot), 0);
}

function squareUp(path: Spot[]): Spot[] {
  const squared: Spot[] = [];
  for (const spot of path) {
    const last = squared.at(-1);
    if (!last) {
      squared.push(spot);
    } else if (distance(last, spot) > SAME_SPOT) {
      squared.push(inLineWith(last, spot));
    }
  }
  return squared;
}

function inLineWith(last: Spot, spot: Spot): Spot {
  const { start, end } = straighten({ start: last, end: spot });
  if (start.x === end.x) {
    return { x: last.x, z: spot.z };
  }
  return start.z === end.z ? { x: spot.x, z: last.z } : spot;
}
