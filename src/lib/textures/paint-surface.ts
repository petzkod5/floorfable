import { SURFACES } from "../materials.ts";
import type { SurfaceName } from "../materials.ts";
import { createConcrete } from "./concrete.ts";
import { createOak } from "./oak.ts";
import { toLinear } from "./paint.ts";
import type { Paint, Pattern } from "./paint.ts";
import { createPaving } from "./paving.ts";
import { createPlaster } from "./plaster.ts";
import { createShingles } from "./shingles.ts";
import { createTile } from "./tile.ts";

export const SURFACE_PIXELS = 1024;

type Pixels = Uint8Array<ArrayBuffer>;
export type SurfacePictures = { pixels: number; color: Pixels; normal: Pixels; average: Paint };
type Painted = { color: Pixels; heights: Float32Array };

const PATTERNS = new Map<SurfaceName, () => Pattern>([
  ["oak", createOak],
  ["tile", createTile],
  ["concrete", createConcrete],
  ["paving", createPaving],
  ["plaster", createPlaster],
  ["shingles", createShingles],
]);

export function paintSurface(name: SurfaceName, pixels: number): SurfacePictures {
  const { color, heights } = paintPattern(patternOf(name), pixels);
  const metersPerPixel = SURFACES[name].meters / pixels;
  return { pixels, color, normal: findNormals(heights, pixels, metersPerPixel), average: averageOf(color) };
}

function patternOf(name: SurfaceName): Pattern {
  const createPattern = PATTERNS.get(name);
  if (typeof createPattern !== "function") {
    throw new TypeError(`There is no pattern for ${name}.`);
  }
  return createPattern();
}

function paintPattern(pattern: Pattern, pixels: number): Painted {
  const color = new Uint8Array(pixels * pixels * 4);
  const heights = new Float32Array(pixels * pixels);
  for (let row = 0; row < pixels; row++) {
    for (let column = 0; column < pixels; column++) {
      const { paint, height } = pattern((column + 0.5) / pixels, (row + 0.5) / pixels);
      const index = row * pixels + column;
      heights[index] = height;
      setPixel(color, index, paint);
    }
  }
  return { color, heights };
}

function findNormals(heights: Float32Array, pixels: number, metersPerPixel: number): Pixels {
  const normal = new Uint8Array(heights.length * 4);
  const heightAt = (column: number, row: number): number =>
    heights[((row + pixels) % pixels) * pixels + ((column + pixels) % pixels)] ?? 0;
  for (let index = 0; index < heights.length; index++) {
    const column = index % pixels;
    const row = Math.floor(index / pixels);
    const x = (heightAt(column - 1, row) - heightAt(column + 1, row)) / (2 * metersPerPixel);
    const y = (heightAt(column, row - 1) - heightAt(column, row + 1)) / (2 * metersPerPixel);
    const length = Math.hypot(x, y, 1);
    setPixel(normal, index, [toShare(x / length), toShare(y / length), toShare(1 / length)]);
  }
  return normal;
}

function setPixel(picture: Pixels, index: number, [red, green, blue]: Paint): void {
  picture[index * 4] = toByte(red);
  picture[index * 4 + 1] = toByte(green);
  picture[index * 4 + 2] = toByte(blue);
  picture[index * 4 + 3] = 255;
}

function averageOf(color: Pixels): Paint {
  const linear = Array.from({ length: 256 }, (_, byte) => toLinear(byte / 255));
  let red = 0;
  let green = 0;
  let blue = 0;
  for (let start = 0; start < color.length; start += 4) {
    red += linear[color[start] ?? 0] ?? 0;
    green += linear[color[start + 1] ?? 0] ?? 0;
    blue += linear[color[start + 2] ?? 0] ?? 0;
  }
  const count = color.length / 4;
  return [red / count, green / count, blue / count];
}

function toShare(slope: number): number {
  return slope / 2 + 0.5;
}

function toByte(share: number): number {
  return Math.round(Math.min(Math.max(share, 0), 1) * 255);
}
