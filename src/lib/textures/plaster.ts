import { rampBetween } from "./mix.ts";
import { createNoise, readRows } from "./noise.ts";
import { blendIn, coat, paintFrom } from "./paint.ts";
import type { Pattern } from "./paint.ts";
import { valueAt } from "./strips.ts";
import { weave } from "./weave.ts";

const PALE = paintFrom("#f6f5f2");
const DEEP = paintFrom("#dcdad5");

export function createPlaster(pixels: number): Pattern {
  const sweep = readRows(createNoise({ columns: 9, rows: 11, seed: 131 }, { octaves: 4, fade: 0.6 }), pixels);
  const stipple = weave(
    createNoise({ columns: 120, rows: 120, seed: 141 }, { octaves: 2, fade: 0.5 }),
    createNoise({ columns: 83, rows: 83, seed: 143 }, { octaves: 2, fade: 0.5 }),
    pixels,
  );
  const grit = readRows(createNoise({ columns: 480, rows: 480, seed: 151 }), pixels);
  const lightness = new Float64Array(pixels);

  return (row, { colors, heights, roughness }) => {
    const strips = { sweep: sweep(row), stipple: stipple(row), grit: grit(row) };
    for (let column = 0; column < pixels; column++) {
      const swept = valueAt(strips.sweep, column);
      const grain = valueAt(strips.grit, column);
      const raised = rampBetween(-0.35, 0.3, valueAt(strips.stipple, column) + swept * 0.4);
      lightness[column] = 0.35 + raised * 0.3 + swept * 0.18 + grain * 0.06;
      roughness[column] = 0.98 - raised * 0.06;
      heights[column] = raised * 0.0004 + swept * 0.0015 + grain * 0.00002;
    }
    coat(colors, DEEP);
    blendIn(colors, PALE, lightness);
  };
}
