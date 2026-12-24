import { Spherical, Vector3 } from "three";

import type { Bounds } from "../../lib/plan/geometry.ts";
import type { Direction } from "./seen-from.ts";

export type Inset = { left: number; right: number; top: number; bottom: number };
export type Shot = { from: Direction; area: Bounds; lens: number; closeness: number; inset: Inset };

export type Shift = { x: number; y: number };

const TILT_ROOM = 1.6;
const SHIFT_PACE = 9;
const MIDDLE_HEIGHT = 1;

export function orbitFor(
  shot: Shot,
  { width, height }: { width: number; height: number },
): { target: Vector3; around: Spherical; fov: number } {
  const { from, area, lens, inset } = shot;
  const across = width - inset.left - inset.right;
  const down = height - inset.top - inset.bottom;
  const distance = distanceFor(shot, across / down) * (height / down);
  const around = new Spherical().setFromVector3(new Vector3(...from).setLength(distance));
  return { target: middleOfArea(area), around, fov: lens };
}

function middleOfArea({ left, right, top, bottom }: Bounds): Vector3 {
  return new Vector3((left + right) / 2, MIDDLE_HEIGHT, (top + bottom) / 2);
}

export function frameHeight(distance: number, fov: number): number {
  return 2 * distance * Math.tan((fov * Math.PI) / 360);
}

function distanceFor({ from, area, lens, closeness }: Shot, aspect: number): number {
  const [x, y, z] = from;
  const flat = Math.hypot(x, z);
  const steepness = y / Math.hypot(flat, y);
  const width = area.right - area.left;
  const depth = area.bottom - area.top;
  const turn = flat < 0.01 ? { cos: 1, sin: 0 } : { cos: Math.abs(z) / flat, sin: Math.abs(x) / flat };
  const across = width * turn.cos + depth * turn.sin;
  const down = (width * turn.sin + depth * turn.cos) * steepness + TILT_ROOM * (1 - steepness);
  return Math.max(down, across / aspect) / closeness / frameHeight(1, lens);
}

export function turnShortest(turn: number): number {
  return turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2));
}

export function isSameShot(first: Shot | null, second: Shot): boolean {
  return first !== null && first.from === second.from && first.lens === second.lens && first.area === second.area;
}

export function shiftFor({ left, right, top, bottom }: Inset): Shift {
  return { x: (right - left) / 2, y: (bottom - top) / 2 };
}

export function easeShift(from: Shift, goal: Shift, seconds: number): Shift {
  if (Math.hypot(goal.x - from.x, goal.y - from.y) < 0.5) {
    return goal;
  }
  const share = 1 - Math.exp(-seconds * SHIFT_PACE);
  return { x: from.x + (goal.x - from.x) * share, y: from.y + (goal.y - from.y) * share };
}
