import { SURFACES } from "../materials.ts";
import type { SurfaceName } from "../materials.ts";
import { createConcrete } from "./concrete.ts";
import { findNormals } from "./normals.ts";
import { createOak } from "./oak.ts";
import { toLinear } from "./paint.ts";
import type { Colors, Paint, Pattern } from "./paint.ts";
import { createPaving } from "./paving.ts";
import type { Pixels } from "./pixels.ts";
import { createPlaster } from "./plaster.ts";
import { createShingles } from "./shingles.ts";
import { valueAt } from "./strips.ts";
import { createTile } from "./tile.ts";

export const SURFACE_PIXELS = 1024;

export type SurfacePictures = { pixels: number; color: Pixels; normal: Pixels; average: Paint };
type Painted = { color: Pixels; heights: Float32Array };

const PATTERNS = new Map<SurfaceName, (pixels: number) => Pattern>([
  ["oak", createOak],
  ["tile", createTile],
  ["concrete", createConcrete],
  ["paving", createPaving],
  ["plaster", createPlaster],
  ["shingles", createShingles],
]);

export function paintSurface(name: SurfaceName, pixels: number): SurfacePictures {
  const { color, heights } = paintPattern(patternOf(name, pixels), pixels);
  const metersPerPixel = SURFACES[name].meters / pixels;
  return { pixels, color, normal: findNormals({ heights, pixels, metersPerPixel }), average: averageOf(color) };
}

function patternOf(name: SurfaceName, pixels: number): Pattern {
  if (pixels % 2 !== 0) {
    throw new RangeError(`A picture ${pixels} pixels wide can't be painted, because half of that isn't whole.`);
  }
  const createPattern = PATTERNS.get(name);
  if (typeof createPattern !== "function") {
    throw new TypeError(`There is no pattern for ${name}.`);
  }
  return createPattern(pixels);
}

function paintPattern(paintRow: Pattern, pixels: number): Painted {
  const color = new Uint8Array(pixels * pixels * 4);
  const bytes = new Uint8ClampedArray(color.buffer);
  const heights = new Float32Array(pixels * pixels);
  const sheet = {
    colors: [new Float64Array(pixels), new Float64Array(pixels), new Float64Array(pixels)],
    heights: new Float64Array(pixels),
  } as const;
  for (let row = 0; row < pixels; row++) {
    paintRow(row, sheet);
    heights.set(sheet.heights, row * pixels);
    printRow(bytes, sheet.colors, row * pixels * 4);
  }
  return { color, heights };
}

function printRow(bytes: Uint8ClampedArray, [red, green, blue]: Colors, start: number): void {
  for (let column = 0; column < red.length; column++) {
    const at = start + column * 4;
    bytes[at] = valueAt(red, column) * 255;
    bytes[at + 1] = valueAt(green, column) * 255;
    bytes[at + 2] = valueAt(blue, column) * 255;
    bytes[at + 3] = 255;
  }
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
