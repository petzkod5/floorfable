import { itemAt } from "../item-at.ts";
import { middleOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { shiftBy } from "./free-place.ts";
import { acrossLine, areParallel } from "./spans.ts";

export type AreaPart = { kind: "corner" | "side"; index: number };

export function moveAreaPart(corners: Spot[], part: AreaPart | null, by: Spot): Spot[] {
  if (part === null) {
    return shiftBy(corners, by);
  }
  return part.kind === "side"
    ? moveSide(corners, part.index, by)
    : corners.flatMap((corner, index) => (index === part.index ? shiftBy([corner], by) : [corner]));
}

export function acrossSide(corners: Spot[], side: number, { x, z }: Spot): Spot {
  const across = acrossLine({ start: itemAt(corners, side), end: cornerAfter(corners, side) });
  const far = x * across.x + z * across.z;
  return { x: across.x * far, z: across.z * far };
}

export function addCornerAfter(corners: Spot[], index: number): Spot[] {
  const middle = middleOf({ start: itemAt(corners, index), end: cornerAfter(corners, index) });
  return corners.toSpliced(index + 1, 0, middle);
}

export function withoutCorner(corners: Spot[], index: number): Spot[] {
  return corners.toSpliced(index, 1);
}

function moveSide(corners: Spot[], side: number, by: Spot): Spot[] {
  const next = (side + 1) % corners.length;
  const [start, end] = [itemAt(corners, side), itemAt(corners, next)];
  const across = acrossSide(corners, side, by);
  const line = { start, end };
  const goesOnBefore = areParallel({ start: itemAt(corners, side - 1), end: start }, line);
  const goesOnAfter = areParallel({ start: end, end: cornerAfter(corners, next) }, line);
  return corners.flatMap((corner, index) => {
    if (index !== side && index !== next) {
      return [corner];
    }
    const moved = shiftBy([corner], across);
    if (index === side) {
      return goesOnBefore ? [corner, ...moved] : moved;
    }
    return goesOnAfter ? [...moved, corner] : moved;
  });
}

function cornerAfter(corners: Spot[], index: number): Spot {
  return itemAt(corners, (index + 1) % corners.length);
}
