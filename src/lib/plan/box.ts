import { distance, isInside, isShorterThan, middleOf } from "./geometry.ts";
import type { Bounds, Spot } from "./geometry.ts";
import type { Wall } from "./model.ts";
import { pointOnWall } from "./walls.ts";

export type Box = { at: Spot; along: Spot; width: number; depth: number };
export type Outline = { corners: Spot[]; edges: Box[] };
type Turn = { cos: number; sin: number; gap: number };

const TOUCHING = 1e-6;

export function facing(angle: number): Spot {
  return { x: Math.sin(angle), z: Math.cos(angle) };
}

export function footprint({ at, angle, width, depth }: Omit<Box, "along"> & { angle: number }): Box {
  return { at, along: { x: Math.cos(angle), z: -Math.sin(angle) }, width, depth };
}

export function wallBox(wall: Wall, stretch: { from: number; to: number } = wholeOf(wall), reach = 0): Box {
  const { from, to } = stretch;
  const along = {
    x: (wall.end.x - wall.start.x) / wall.length,
    z: (wall.end.z - wall.start.z) / wall.length,
  };
  return { at: pointOnWall(wall, (from + to) / 2), along, width: to - from, depth: wall.thickness + reach * 2 };
}

function wholeOf({ length, extendStart, extendEnd }: Wall): { from: number; to: number } {
  return { from: -extendStart, to: length + extendEnd };
}

export function boxAround({ left, right, top, bottom }: Bounds, reach: number): Box {
  return {
    at: { x: (left + right) / 2, z: (top + bottom) / 2 },
    along: { x: 1, z: 0 },
    width: right - left + reach * 2,
    depth: bottom - top + reach * 2,
  };
}

export function cornersOf({ at, along, width, depth }: Box): Spot[] {
  const across = { x: (along.x * width) / 2, z: (along.z * width) / 2 };
  const down = { x: (-along.z * depth) / 2, z: (along.x * depth) / 2 };
  return [
    { x: at.x - across.x - down.x, z: at.z - across.z - down.z },
    { x: at.x + across.x - down.x, z: at.z + across.z - down.z },
    { x: at.x + across.x + down.x, z: at.z + across.z + down.z },
    { x: at.x - across.x + down.x, z: at.z - across.z + down.z },
  ];
}

export function overlaps(first: Box, second: Box): boolean {
  if (isFarApart(first, second, 0)) {
    return false;
  }
  return !isSplitBy(first, second, -TOUCHING);
}

export function isNear(first: Box, second: Box, gap: number): boolean {
  if (isFarApart(first, second, gap) || isSplitBy(first, second, gap + TOUCHING)) {
    return false;
  }
  return (
    overlaps(first, second) ||
    cornersOf(first).some((corner) => isWithin(gap, corner, second)) ||
    cornersOf(second).some((corner) => isWithin(gap, corner, first))
  );
}

export function outlineOf(corners: Spot[]): Outline {
  const edges = corners.flatMap((start, index) => {
    const end = corners[(index + 1) % corners.length] ?? start;
    const length = distance(start, end);
    if (length < TOUCHING) {
      return [];
    }
    const along = { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
    return [{ at: middleOf({ start, end }), along, width: length, depth: 0 }];
  });
  return { corners, edges };
}

export function isBoxInside(box: Box, { corners, edges }: Outline): boolean {
  return cornersOf(box).every((corner) => isInside(corner, corners)) && !edges.some((edge) => overlaps(box, edge));
}

export function distanceToBox(spot: Spot, { at, along, width, depth }: Box): number {
  const x = spot.x - at.x;
  const z = spot.z - at.z;
  const beyondSide = Math.abs(x * along.x + z * along.z) - width / 2;
  const beyondFront = Math.abs(z * along.x - x * along.z) - depth / 2;
  return Math.hypot(Math.max(beyondSide, 0), Math.max(beyondFront, 0));
}

export function isWithin(reach: number, spot: Spot, { at, along, width, depth }: Box): boolean {
  const x = spot.x - at.x;
  const z = spot.z - at.z;
  const beyondSide = Math.abs(x * along.x + z * along.z) - width / 2;
  const beyondFront = Math.abs(z * along.x - x * along.z) - depth / 2;
  if (beyondSide >= reach || beyondFront >= reach) {
    return false;
  }
  return isShorterThan(reach, Math.max(beyondSide, 0), Math.max(beyondFront, 0));
}

export function leastDistanceToBox(spot: Spot, { at, along, width, depth }: Box): number {
  const x = spot.x - at.x;
  const z = spot.z - at.z;
  return Math.max(Math.abs(x * along.x + z * along.z) - width / 2, Math.abs(z * along.x - x * along.z) - depth / 2);
}

function isFarApart(first: Box, second: Box, gap: number): boolean {
  const reach = (first.width + first.depth + second.width + second.depth) / 2 + gap;
  return Math.abs(second.at.x - first.at.x) > reach || Math.abs(second.at.z - first.at.z) > reach;
}

function isSplitBy(first: Box, second: Box, gap: number): boolean {
  const cos = Math.abs(first.along.x * second.along.x + first.along.z * second.along.z);
  const sin = Math.abs(first.along.x * second.along.z - first.along.z * second.along.x);
  return hasGapBeside(first, second, { cos, sin, gap }) || hasGapBeside(second, first, { cos, sin, gap });
}

function hasGapBeside(box: Box, other: Box, { cos, sin, gap }: Turn): boolean {
  const x = other.at.x - box.at.x;
  const z = other.at.z - box.at.z;
  const sideways = Math.abs(x * box.along.x + z * box.along.z);
  const ahead = Math.abs(z * box.along.x - x * box.along.z);
  return (
    sideways > (box.width + other.width * cos + other.depth * sin) / 2 + gap ||
    ahead > (box.depth + other.width * sin + other.depth * cos) / 2 + gap
  );
}
