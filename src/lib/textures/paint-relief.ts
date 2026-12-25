import { RELIEFS } from "../reliefs.ts";
import type { ReliefName } from "../reliefs.ts";
import { createCloth } from "./cloth.ts";
import { findNormals } from "./normals.ts";
import type { Sheet } from "./paint.ts";
import type { Pixels } from "./pixels.ts";
import { createRoughnessPrint } from "./roughness.ts";
import type { Roughness } from "./roughness.ts";
import { createWood } from "./wood.ts";

export type ReliefPictures = { pixels: number; normal: Pixels; roughness: Roughness };
export type ReliefPattern = (row: number, sheet: Pick<Sheet, "heights" | "roughness">) => void;

const PATTERNS: Record<ReliefName, (pixels: number) => ReliefPattern> = { wood: createWood, cloth: createCloth };

export function paintRelief(name: ReliefName, pixels: number): ReliefPictures {
  const paintRow = PATTERNS[name](pixels);
  const heights = new Float32Array(pixels * pixels);
  const roughness = createRoughnessPrint(pixels);
  const sheet = { heights: new Float64Array(pixels), roughness: new Float64Array(pixels) };
  for (let row = 0; row < pixels; row++) {
    paintRow(row, sheet);
    heights.set(sheet.heights, row * pixels);
    roughness.addRow(sheet.roughness, row);
  }
  const normal = findNormals({ heights, pixels, metersPerPixel: RELIEFS[name].meters / pixels });
  return { pixels, normal, roughness: roughness.finish() };
}
