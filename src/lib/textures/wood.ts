import { rampBetween } from "./mix.ts";
import { createNoise, readRows } from "./noise.ts";
import type { ReliefPattern } from "./paint-relief.ts";
import { valueAt } from "./strips.ts";

export function createWood(pixels: number): ReliefPattern {
  const fibre = readRows(createNoise({ columns: 4, rows: 75, seed: 221 }, { octaves: 2, fade: 0.6 }), pixels);
  const pore = readRows(createNoise({ columns: 14, rows: 150, seed: 223 }), pixels);

  return (row, { heights, roughness }) => {
    const strips = { fibre: fibre(row), pore: pore(row) };
    for (let column = 0; column < pixels; column++) {
      const fibres = valueAt(strips.fibre, column);
      const pores = rampBetween(0.15, 0.6, valueAt(strips.pore, column));
      heights[column] = fibres * 0.0008 - pores * 0.0005;
      roughness[column] = 0.75 - fibres * 0.15 + pores * 0.2;
    }
  };
}
