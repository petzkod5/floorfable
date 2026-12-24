import { itemAt } from "../item-at.ts";
import { SHINGLES, SURFACES } from "../materials.ts";
import { drawMany } from "./chance.ts";
import { mix, rampBetween } from "./mix.ts";
import { createNoise, readRows } from "./noise.ts";
import { blendIn, coat, paintFrom, shadeBy } from "./paint.ts";
import type { Pattern } from "./paint.ts";
import { layPieces } from "./pieces.ts";
import { valueAt } from "./strips.ts";

const SLATE = paintFrom("#646c72");
const WEATHERED = paintFrom("#7b7f80");
const GAP = paintFrom("#2b2f33");
const THICKNESS = 0.005;

export function createShingles(pixels: number): Pattern {
  const { meters } = SURFACES.shingles;
  const shingles = layPieces(SHINGLES, meters, pixels);
  const count = SHINGLES.columns * SHINGLES.rows;
  const wears = drawMany(count, 202);
  const looks = drawMany(count, 201).map((light, index) => ({
    light: mix(0.84, 1.12, light),
    wear: itemAt(wears, index) * 0.6,
  }));
  const cloud = readRows(createNoise({ columns: 12, rows: 12, seed: 203 }, { octaves: 4, fade: 0.6 }), pixels);
  const grit = readRows(createNoise({ columns: 420, rows: 420, seed: 208 }), pixels);
  const depth = meters / SHINGLES.rows;
  const strips = {
    wears: new Float64Array(pixels),
    lights: new Float64Array(pixels),
    gaps: new Float64Array(pixels),
  };

  return (row, { colors, heights }) => {
    const { indexes, fromMiddle, toEdges } = shingles(row);
    const noises = { cloud: cloud(row), grit: grit(row) };
    const thickness = THICKNESS * (1 - (fromMiddle.y / depth + 0.5) * 0.8);
    for (let column = 0; column < pixels; column++) {
      const { light, wear } = itemAt(looks, indexes[column] ?? 0);
      const grain = valueAt(noises.grit, column);
      const top = rampBetween(0.0015, 0.005, valueAt(toEdges, column));
      strips.wears[column] = wear + valueAt(noises.cloud, column) * 0.3;
      strips.lights[column] = light + grain * 0.16;
      strips.gaps[column] = 1 - top;
      heights[column] = top * thickness + grain * 0.0002;
    }
    coat(colors, SLATE);
    blendIn(colors, WEATHERED, strips.wears);
    shadeBy(colors, strips.lights);
    blendIn(colors, GAP, strips.gaps);
  };
}
