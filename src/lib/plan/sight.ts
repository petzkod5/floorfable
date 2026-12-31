import { inFrame } from "./geometry.ts";
import type { Plan } from "./model.ts";
import type { Point } from "./path.ts";
import { wallBlocks } from "./wall-gaps.ts";
import type { Block } from "./wall-gaps.ts";
import { GLASS_THICKNESS } from "./walls.ts";

type Range = { from: number; to: number };

const EVERYWHERE = { from: -Infinity, to: Infinity };
const NOWHERE = { from: Infinity, to: -Infinity };

export function sightBlocks(plan: Plan): Block[] {
  return wallBlocks(plan).filter(({ halfThickness }) => halfThickness > GLASS_THICKNESS);
}

export function shareInSight(eye: Point, points: Point[], blocks: Block[]): number {
  const seen = points.filter((point) => !blocks.some((block) => isBetween(block, eye, point)));
  return seen.length / points.length;
}

function isBetween(block: Block, eye: Point, point: Point): boolean {
  const { origin, along, halfThickness, from, to, bottom, top } = block;
  const start = inFrame(eye, origin, along);
  const end = inFrame(point, origin, along);
  const ranges = [
    shareInside(start.x, end.x, { from, to }),
    shareInside(start.z, end.z, { from: -halfThickness, to: halfThickness }),
    shareInside(eye.y, point.y, { from: bottom, to: top }),
  ];
  const enters = Math.max(0, ...ranges.map((range) => range.from));
  const leaves = Math.min(1, ...ranges.map((range) => range.to));
  return enters < leaves;
}

function shareInside(start: number, end: number, { from, to }: Range): Range {
  const span = end - start;
  if (span === 0) {
    return start > from && start < to ? EVERYWHERE : NOWHERE;
  }
  const first = (from - start) / span;
  const second = (to - start) / span;
  return { from: Math.min(first, second), to: Math.max(first, second) };
}
