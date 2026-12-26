import { Color } from "three";

import { daylight } from "../../lib/daylight.ts";
import type { Daylight } from "../../lib/daylight.ts";
import { clamp } from "../../lib/plan/geometry.ts";

type AmbientSplit = { room: number; sky: number; whole: Color };

const NIGHT = daylight(-90).sky.intensity;
const DAY = daylight(90).sky.intensity;
const DAY_SHARE = 0.3;
const NIGHT_SHARE = 0.06;

export function splitAmbient(sky: Daylight["sky"], hasPicture: boolean): AmbientSplit {
  if (!hasPicture) {
    return { room: 0, sky: sky.intensity, whole: new Color(0, 0, 0) };
  }
  const day = clamp((sky.intensity - NIGHT) / (DAY - NIGHT), 0, 1);
  const share = NIGHT_SHARE + (DAY_SHARE - NIGHT_SHARE) * day;
  const whole = new Color(sky.color).lerp(new Color(sky.bounce), 0.5).multiplyScalar(sky.intensity / Math.PI);
  return { room: brightnessOf(whole) * share, sky: sky.intensity * (1 - share), whole };
}

export function brightnessOf({ r: red, g: green, b: blue }: Color): number {
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
