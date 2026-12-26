import { Color } from "three";
import type { BufferGeometry } from "three";

import { FINISH_NAMES } from "../../lib/finishes.ts";
import type { FinishName } from "../../lib/finishes.ts";

const RED_SHARE = 0.2126;
const GREEN_SHARE = 0.7152;
const BLUE_SHARE = 0.0722;

export function recolor(shape: BufferGeometry, finish: FinishName, color: string): void {
  const wanted = new Color(color);
  const colors = shape.getAttribute("color");
  const finishes = shape.getAttribute("finish");
  const painted = Array.from({ length: colors.count }, (_, corner) => corner)
    .filter((corner) => finishes.getX(corner) === FINISH_NAMES.indexOf(finish))
    .map((corner) => ({ corner, brightness: brightnessOf(new Color().fromBufferAttribute(colors, corner)) }));
  const brightest = Math.max(...painted.map(({ brightness }) => brightness));
  for (const { corner, brightness } of painted) {
    const { r, g, b } = wanted.clone().multiplyScalar(brightness / brightest);
    colors.setXYZ(corner, r, g, b);
  }
}

function brightnessOf({ r, g, b }: Color): number {
  return r * RED_SHARE + g * GREEN_SHARE + b * BLUE_SHARE;
}
