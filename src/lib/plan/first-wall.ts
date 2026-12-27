import type { Box } from "./box.ts";
import type { Segment, Spot } from "./geometry.ts";
import { away } from "./path.ts";

export type WallAhead = { point: Spot; normal: Spot };
type Side = { way: Spot; half: number };
type Crossing = { from: number; to: number; normal: Spot };

const PARALLEL = 1e-9;
const NOWHERE: Spot = { x: 0, z: 0 };

export function firstWallOn(line: Segment, walls: Box[]): WallAhead | null {
  let first: Crossing | null = null;
  for (const wall of walls) {
    const crossing = crossBox(line, wall);
    if (crossing && isAhead(crossing) && crossing.from < (first?.from ?? Infinity)) {
      first = crossing;
    }
  }
  return first && { point: away(line.start, wayAlong(line), first.from), normal: first.normal };
}

export function crossBox(line: Segment, { at, along, width, depth }: Box): Crossing | null {
  const across = { x: -along.z, z: along.x };
  const lengthwise = crossSide(line, at, { way: along, half: width / 2 });
  const sideways = crossSide(line, at, { way: across, half: depth / 2 });
  const later = lengthwise.from > sideways.from ? lengthwise : sideways;
  const to = Math.min(lengthwise.to, sideways.to);
  return later.from < to ? { ...later, to } : null;
}

export function isAhead({ from }: Pick<Crossing, "from">): boolean {
  return from >= 0 && from <= 1;
}

function crossSide(line: Segment, middle: Spot, { way, half }: Side): Crossing {
  const offset = dot({ x: line.start.x - middle.x, z: line.start.z - middle.z }, way);
  const speed = dot(wayAlong(line), way);
  if (Math.abs(speed) < PARALLEL) {
    const isBetween = Math.abs(offset) < half;
    return { from: isBetween ? -Infinity : Infinity, to: isBetween ? Infinity : -Infinity, normal: NOWHERE };
  }
  const side = -Math.sign(speed);
  return {
    from: (side * half - offset) / speed,
    to: (-side * half - offset) / speed,
    normal: { x: way.x * side, z: way.z * side },
  };
}

function wayAlong({ start, end }: Segment): Spot {
  return { x: end.x - start.x, z: end.z - start.z };
}

export function dot(first: Spot, second: Spot): number {
  return first.x * second.x + first.z * second.z;
}
