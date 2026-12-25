import type { Pixels } from "./pixels.ts";
import { valueAt } from "./strips.ts";
import type { Strip } from "./strips.ts";

export type Roughness = { pixels: number; picture: Pixels; average: number };
type RoughnessPrint = { addRow: (strip: Strip, row: number) => void; finish: () => Roughness };

const CHANNELS = 4;
const GREEN = 1;
const OPACITY = 3;

export function createRoughnessPrint(fullPixels: number): RoughnessPrint {
  const pixels = fullPixels / 2;
  const sums = new Float64Array(pixels);
  const picture = new Uint8Array(pixels * pixels * CHANNELS);
  const bytes = new Uint8ClampedArray(picture.buffer);
  let total = 0;

  function printSums(start: number): void {
    for (let column = 0; column < pixels; column++) {
      const at = (start + column) * CHANNELS;
      bytes[at + GREEN] = (valueAt(sums, column) / 4) * 255;
      bytes[at + OPACITY] = 255;
      total += bytes[at + GREEN] ?? 0;
    }
  }

  return {
    addRow: (strip, row) => {
      const isFirst = row % 2 === 0;
      for (let column = 0; column < pixels; column++) {
        const pair = valueAt(strip, column * 2) + valueAt(strip, column * 2 + 1);
        sums[column] = isFirst ? pair : valueAt(sums, column) + pair;
      }
      if (!isFirst) {
        printSums(((row - 1) / 2) * pixels);
      }
    },
    finish: () => ({ pixels, picture, average: total / (pixels * pixels) / 255 }),
  };
}
