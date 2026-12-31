import { Color } from "three";

import type { Finish } from "../../../lib/plan/flooring/flooring.ts";
import { brightnessOf } from "../room-light.ts";

const BRIGHT = 0.18;

export function patternFor(id: string, finish: Finish): string {
  return `url(#${id}${patternName(finish)})`;
}

export function patternName({ material, color }: Finish): string {
  return `${material}-${toneOn(color)}`;
}

export function toneOn(color: string): "dark" | "light" {
  return brightnessOf(new Color(color)) > BRIGHT ? "dark" : "light";
}
