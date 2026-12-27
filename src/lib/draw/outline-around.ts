import { boundsOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { joinOutlines } from "./join-outlines.ts";
import { crossesItself } from "./outlines.ts";
import type { DrawnRoom } from "./sketch.ts";

export function outlineAround(rooms: DrawnRoom[]): Spot[] {
  const [first = [], ...others] = rooms.filter(({ kind }) => kind !== "outdoor").map(({ corners }) => corners);
  return joinAll(first, others) ?? boxAround([first, ...others].flat());
}

function joinAll(outline: Spot[], left: Spot[][]): Spot[] | null {
  if (left.length === 0) {
    return outline;
  }
  for (const other of left) {
    const joined = joinOutlines(outline, other).outline;
    if (joined && !crossesItself(joined)) {
      return joinAll(
        joined,
        left.filter((one) => one !== other),
      );
    }
  }
  return null;
}

function boxAround(spots: Spot[]): Spot[] {
  const { left, right, top, bottom } = boundsOf(spots);
  return rectangle({ x: left, z: top }, { x: right, z: bottom });
}

export function rectangle(from: Spot, to: Spot): Spot[] {
  const [left, right] = [Math.min(from.x, to.x), Math.max(from.x, to.x)];
  const [top, bottom] = [Math.min(from.z, to.z), Math.max(from.z, to.z)];
  return [
    { x: left, z: top },
    { x: right, z: top },
    { x: right, z: bottom },
    { x: left, z: bottom },
  ];
}
