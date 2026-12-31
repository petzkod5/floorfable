import { drawMany } from "./chance.ts";
import { mix, rampBetween } from "./mix.ts";
import { createNoise, readRows } from "./noise.ts";
import { coat, paintFrom, shadeBy } from "./paint.ts";
import type { Pattern } from "./paint.ts";
import { valueAt } from "./strips.ts";
import { plantTufts } from "./tufts.ts";
import { weave } from "./weave.ts";

const YARN = paintFrom("#d8d6d2");
const TUFTS = 180;
const PILE = 0.0045;

export function createCarpet(pixels: number): Pattern {
  const tufts = plantTufts({ count: TUFTS, seed: 221 }, pixels);
  const yarns = Float64Array.from(drawMany(TUFTS * TUFTS, 227), (chance) => 1 - chance * chance * 0.35);
  const nap = weave(
    createNoise({ columns: 14, rows: 14, seed: 229 }, { octaves: 3, fade: 0.7 }),
    createNoise({ columns: 11, rows: 11, seed: 233 }, { octaves: 3, fade: 0.7 }),
    pixels,
  );
  const fuzz = readRows(createNoise({ columns: 400, rows: 400, seed: 239 }), pixels);
  const lights = new Float64Array(pixels);

  return (row, { colors, heights, roughness }) => {
    const { tops, indexes } = tufts(row);
    const strips = { nap: nap(row), fuzz: fuzz(row) };
    for (let column = 0; column < pixels; column++) {
      const top = valueAt(tops, column);
      const leaning = valueAt(strips.nap, column);
      const loose = valueAt(strips.fuzz, column);
      const raised = rampBetween(0.05, 0.8, top + loose * 0.3);
      lights[column] = mix(0.6, 1, raised) * valueAt(yarns, indexes[column] ?? 0) * (1 + leaning * 0.24);
      heights[column] = (top + loose * 0.2) * PILE;
      roughness[column] = 1;
    }
    coat(colors, YARN);
    shadeBy(colors, lights);
  };
}
