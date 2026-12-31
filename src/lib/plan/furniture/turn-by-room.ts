import { outlineOf } from "../box.ts";
import type { Spot } from "../geometry.ts";

export type Way = "left" | "right";

const QUARTER_TURN = Math.PI / 2;
const STEP = Math.PI / 8;
const ALREADY_THERE = 1e-6;

export function alongLongestSide(corners: Spot[] | null): number {
  const [longest] = corners ? outlineOf(corners).edges.toSorted((first, second) => second.width - first.width) : [];
  return longest ? Math.atan2(-longest.along.z, longest.along.x) : 0;
}

export function squaredUp(angle: number, alongRoom: number): number {
  return alongRoom + Math.round((angle - alongRoom) / QUARTER_TURN) * QUARTER_TURN;
}

export function nextStep(angle: number, way: Way, alongRoom: number): number {
  const steps = (angle - alongRoom) / STEP;
  const next = way === "left" ? Math.floor(steps + ALREADY_THERE) + 1 : Math.ceil(steps - ALREADY_THERE) - 1;
  return alongRoom + next * STEP;
}
