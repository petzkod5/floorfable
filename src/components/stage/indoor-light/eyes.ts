import { clamp } from "../../../lib/plan/geometry.ts";
import { prefersStillness } from "../prefers-stillness.ts";

export const LONGEST_FRAME = 1 / 30;
const SECONDS_TO_ADJUST = 1.2;

export function adjustTo(isIndoors: boolean, indoors: number, delta: number): number {
  const step = prefersStillness() ? 1 : Math.min(delta, LONGEST_FRAME) / SECONDS_TO_ADJUST;
  return clamp(indoors + (isIndoors ? step : -step), 0, 1);
}
