import type { Level } from "../house/level.ts";
import { itemAt } from "../item-at.ts";
import { wallBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { boundsOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import { wayToward } from "../plan/paint/surface-names.ts";

const AGAINST = 0.2;
const THIRD = 1 / 3;
const DEGREES = 180 / Math.PI;

export type Compass = (toward: Spot) => string;

export function compassFor(north: number): Compass {
  return ({ x, z }) => wayToward(Math.atan2(x, -z) * DEGREES + north);
}

export function wallsBehind(box: Box, { placed }: Level): Spot[] {
  return placed.walls.flatMap((wall) => towardWall(box, wallBox(wall)) ?? []);
}

export function describeWhere(box: Box, { level, room }: { level: Level; room: Room | null }, way: Compass): string {
  if (!room) {
    return "between the rooms";
  }
  const walls = [...new Set(wallsBehind(box, level).map((toward) => way(toward)))];
  if (walls.length === 0) {
    return describePart(box.at, room, way);
  }
  return walls.length === 1
    ? `against the ${itemAt(walls, 0)} wall`
    : `in the corner of the ${walls.slice(0, 2).join(" and ")} walls`;
}

function describePart({ x, z }: Spot, { corners }: Room, way: Compass): string {
  const { left, right, top, bottom } = boundsOf(corners);
  const toward = { x: thirdOf((x - left) / (right - left)), z: thirdOf((z - top) / (bottom - top)) };
  return toward.x === 0 && toward.z === 0 ? "in the middle" : `in the ${way(toward)} part`;
}

function thirdOf(share: number): number {
  if (share < THIRD) {
    return -1;
  }
  return share > 1 - THIRD ? 1 : 0;
}

function towardWall(box: Box, wall: Box): Spot | null {
  const { x, z } = { x: wall.at.x - box.at.x, z: wall.at.z - box.at.z };
  const across = x * -wall.along.z + z * wall.along.x;
  const alongside = Math.abs(x * wall.along.x + z * wall.along.z);
  const cos = Math.abs(box.along.x * wall.along.x + box.along.z * wall.along.z);
  const sin = Math.abs(box.along.x * wall.along.z - box.along.z * wall.along.x);
  const gap = Math.abs(across) - (wall.depth + box.depth * cos + box.width * sin) / 2;
  const side = across < 0 ? -1 : 1;
  return gap < AGAINST && alongside < wall.width / 2 ? { x: -wall.along.z * side, z: wall.along.x * side } : null;
}
