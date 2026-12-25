import { rampBetween } from "./mix.ts";
import { createNoise, readRows } from "./noise.ts";
import { blendIn, coat, paintFrom } from "./paint.ts";
import type { Pattern } from "./paint.ts";
import { valueAt } from "./strips.ts";
import { weave } from "./weave.ts";

const PALE = paintFrom("#bcbdb8");
const DEEP = paintFrom("#8d8f8c");
const PIT = paintFrom("#5d5e5b");

export function createConcrete(pixels: number): Pattern {
  const stain = weave(
    createNoise({ columns: 6, rows: 6, seed: 71 }, { octaves: 6, fade: 0.7 }),
    createNoise({ columns: 4, rows: 4, seed: 76 }, { octaves: 6, fade: 0.7 }),
    pixels,
  );
  const sweep = readRows(createNoise({ columns: 5, rows: 26, seed: 81 }, { octaves: 3, fade: 0.5 }), pixels);
  const pit = weave(
    createNoise({ columns: 150, rows: 150, seed: 91 }),
    createNoise({ columns: 90, rows: 90, seed: 94 }),
    pixels,
  );
  const pitted = readRows(createNoise({ columns: 9, rows: 9, seed: 92 }), pixels);
  const sand = readRows(createNoise({ columns: 480, rows: 480, seed: 93 }), pixels);
  const depths = new Float64Array(pixels);
  const pitDepths = new Float64Array(pixels);

  return (row, { colors, heights, roughness }) => {
    const strips = { stain: stain(row), sweep: sweep(row), pit: pit(row), pitted: pitted(row), sand: sand(row) };
    for (let column = 0; column < pixels; column++) {
      const pits = rampBetween(0.72, 0.88, valueAt(strips.pit, column) + valueAt(strips.pitted, column) * 0.15);
      const stained = valueAt(strips.stain, column);
      const swept = valueAt(strips.sweep, column);
      const grain = valueAt(strips.sand, column);
      depths[column] = 0.45 + stained * 0.75 + swept * 0.2 + grain * 0.12;
      pitDepths[column] = pits * 0.7;
      roughness[column] = 0.74 - swept * 0.12 + stained * 0.1 + pits * 0.2;
      heights[column] = (swept + stained) * 0.0012 + grain * 0.00008 - pits * 0.0012;
    }
    coat(colors, PALE);
    blendIn(colors, DEEP, depths);
    blendIn(colors, PIT, pitDepths);
  };
}
