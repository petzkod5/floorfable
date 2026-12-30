import { Color } from "three";

import type { Finish } from "../../../lib/plan/flooring/flooring.ts";

const BRIGHT = 0.18;

export function patternFor(id: string, finish: Finish): string {
  return `url(#${id}${patternName(finish)})`;
}

export function patternName({ material, color }: Finish): string {
  return `${material}-${toneOn(color)}`;
}

export function toneOn(color: string): "dark" | "light" {
  const { r: red, g: green, b: blue } = new Color(color);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > BRIGHT ? "dark" : "light";
}
