import { cornersOf, wallBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { boundsOf, inFrame } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { directionOf } from "../plan/walls.ts";
import { isLanding } from "./ramps.ts";
import type { Ramp } from "./ramps.ts";

export type Beside = { wall: Wall; gap: number; end: number };
export type Side = { box: Box; way: Spot; most: number };

const PARALLEL = 0.98;
const DEEPEST_IN_WALL = 0.3;
const WIDEST_GAP = { flight: 0.35, landing: 0.6 };
const LEAST_BESIDE = 0.35;

export function closedSides(ramp: Ramp, before: Ramp | undefined, after: Ramp | undefined): Side[] {
  const { box } = ramp;
  return isLanding(ramp)
    ? closedWays(box, before, after).map((way) => ({ box, way, most: WIDEST_GAP.landing }))
    : sidesOf(box).map((way) => ({ box, way, most: WIDEST_GAP.flight }));
}

export function wallsBeside({ box, way, most }: Side, walls: Wall[]): Beside[] {
  const length = box[sideAlong(box, way)];
  const across = box.width + box.depth - length;
  return walls.flatMap((wall) => {
    const { x, z } = directionOf(wall);
    const { left, right, top, bottom } = boundsOf(
      cornersOf(wallBox(wall)).map((corner) => inFrame(corner, box.at, way)),
    );
    const shared = Math.min(bottom, across / 2) - Math.max(top, -across / 2);
    const gap = left - length / 2;
    const isBeside = Math.abs(x * way.x + z * way.z) < Math.sqrt(1 - PARALLEL ** 2);
    const isNear = gap > -DEEPEST_IN_WALL && gap < most;
    return isBeside && isNear && shared > across * LEAST_BESIDE ? [{ wall, gap, end: right - length / 2 }] : [];
  });
}

export function sidesOf({ along }: Box): [Spot, Spot] {
  return [
    { x: -along.z, z: along.x },
    { x: along.z, z: -along.x },
  ];
}

export function stretch(box: Box, way: Spot, by: number): Box {
  const side = sideAlong(box, way);
  return { ...box, at: away(box.at, way, by / 2), [side]: box[side] + by };
}

function closedWays(box: Box, before: Ramp | undefined, after: Ramp | undefined): Spot[] {
  const from = before?.box.along ?? box.along;
  const on = after?.box.along ?? box.along;
  const open = [{ x: -from.x, z: -from.z }, on];
  const ways = [box.along, { x: -box.along.x, z: -box.along.z }, ...sidesOf(box)];
  return ways.filter((way) => open.every((other) => way.x * other.x + way.z * other.z < PARALLEL));
}

function sideAlong({ along }: Box, way: Spot): "width" | "depth" {
  return Math.abs(along.x * way.x + along.z * way.z) > PARALLEL ? "width" : "depth";
}
