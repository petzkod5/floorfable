import { Color } from "three";

import { exposure, FADES_TO_WHITE, LEVELS_OFF_FROM, ROOM_ABOVE } from "./film-color.ts";

const WHITEST = 0.99;

export function beforeFilm(wanted: string): Color {
  return beforeCurve(wanted).multiplyScalar(1 / exposure.value);
}

export function beforeCurve(wanted: string): Color {
  const shown = new Color(wanted);
  const levelled = Math.min(WHITEST, Math.max(shown.r, shown.g, shown.b));
  if (levelled < LEVELS_OFF_FROM) {
    return shown;
  }
  const peak = ROOM_ABOVE ** 2 / (1 - levelled) - ROOM_ABOVE + LEVELS_OFF_FROM;
  const colorKept = 1 / (FADES_TO_WHITE * (peak - levelled) + 1);
  return shown.lerp(new Color(levelled, levelled, levelled), 1 - 1 / colorKept).multiplyScalar(peak / levelled);
}
