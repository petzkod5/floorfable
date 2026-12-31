import type { Spot } from "../geometry.ts";
import type { Wall } from "../model.ts";
import { distanceAlongWall, pointOnWall } from "../walls.ts";

export type Side = 1 | -1;
export type Stretch = { wall: Wall; side: Side; from: number; to: number };

export const SIDES: Side[] = [1, -1];
export const LOOK_DISTANCE = 0.25;
const TOUCHING = 0.02;
const STANDS_OUT = 0.05;
const NEARLY_PARALLEL = 0.2;
const CORNER_REACH = 0.1;

export function stretchesOf(wall: Wall, side: Side, walls: Wall[]): Stretch[] {
  const cuts = wallsMeeting(wall, side, walls)
    .filter((at) => at > CORNER_REACH && at < wall.length - CORNER_REACH)
    .toSorted((first, second) => first - second);
  const starts = [-wall.extendStart, ...cuts];
  return starts.map((from, index) => ({ wall, side, from, to: cuts[index] ?? wall.length + wall.extendEnd }));
}

export function wallsMeeting(wall: Wall, side: Side, walls: Wall[]): number[] {
  return walls.flatMap((other) => {
    const at = other === wall ? null : findMeeting(wall, side, other);
    return at === null ? [] : [at];
  });
}

function findMeeting(wall: Wall, side: Side, other: Wall): number | null {
  const start = heightOver(other.start, wall, side);
  const end = heightOver(other.end, wall, side);
  const isParallel = Math.abs(start - end) / other.length < NEARLY_PARALLEL;
  const reachesWall = Math.min(start, end) <= TOUCHING;
  const standsOut = Math.max(start, end) > STANDS_OUT;
  if (isParallel || !reachesWall || !standsOut) {
    return null;
  }
  const at = distanceAlongWall(pointOnWall(other, (start / (start - end)) * other.length), wall);
  return at >= -CORNER_REACH && at <= wall.length + CORNER_REACH ? at : null;
}

export function outwardFrom({ wall, side }: Pick<Stretch, "wall" | "side">): Spot {
  return {
    x: (side * (wall.start.z - wall.end.z)) / wall.length,
    z: (side * (wall.end.x - wall.start.x)) / wall.length,
  };
}

export function spotOnFace({ wall, side }: Pick<Stretch, "wall" | "side">, along: number, gap = 0): Spot {
  const { x, z } = pointOnWall(wall, along);
  const outward = outwardFrom({ wall, side });
  const reach = wall.thickness / 2 + gap;
  return { x: x + outward.x * reach, z: z + outward.z * reach };
}

export function heightOver(spot: Spot, wall: Wall, side: Side): number {
  const outward = outwardFrom({ wall, side });
  return (spot.x - wall.start.x) * outward.x + (spot.z - wall.start.z) * outward.z - wall.thickness / 2;
}
