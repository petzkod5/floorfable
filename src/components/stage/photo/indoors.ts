import { MathUtils } from "three";

import { lampLight } from "../lamps.ts";

export const CEILING_GLOW = 0.15;
const LONGER_BY_DAYLIGHT = 5;
const LONGER_BY_LAMPLIGHT = 2;

export function longerIndoors(): number {
  return MathUtils.lerp(LONGER_BY_DAYLIGHT, LONGER_BY_LAMPLIGHT, lampLight.value);
}
