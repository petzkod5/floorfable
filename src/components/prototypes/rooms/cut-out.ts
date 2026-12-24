import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Bounds } from "../../../lib/plan/geometry.ts";
import type { Room, Wall } from "../../../lib/plan/model.ts";

const TOUCHING = 0.06;
const HAIR = 0.002;

export function cutOut({ corners }: Room, walls: Wall[]): Bounds {
  const { left, right, top, bottom } = boundsOf(corners);
  const halfWallAcross = (at: number): number =>
    thickest(walls.filter(({ start, end }) => isOn(start.x, end.x, at) && isWithin([start.z, end.z], [top, bottom])));
  const halfWallAlong = (at: number): number =>
    thickest(walls.filter(({ start, end }) => isOn(start.z, end.z, at) && isWithin([start.x, end.x], [left, right])));
  return {
    left: left - halfWallAcross(left),
    right: right + halfWallAcross(right),
    top: top - halfWallAlong(top),
    bottom: bottom + halfWallAlong(bottom),
  };
}

function thickest(walls: Wall[]): number {
  return Math.max(0, ...walls.map(({ thickness }) => thickness / 2)) + HAIR;
}

function isOn(start: number, end: number, at: number): boolean {
  return Math.abs(start - at) < TOUCHING && Math.abs(end - at) < TOUCHING;
}

function isWithin(wall: [number, number], side: [number, number]): boolean {
  return Math.max(...wall) > side[0] + TOUCHING && Math.min(...wall) < side[1] - TOUCHING;
}
