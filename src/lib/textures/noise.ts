import { createRowAdder, drawSlopes, spreadOver } from "./lattice.ts";
import type { Lattice, Slopes } from "./lattice.ts";
import type { Rows } from "./strips.ts";

export type Noise = { lattice: Lattice; slopes: Slopes }[];
export type Layers = { octaves: number; fade: number };

const FULL_RANGE = Math.SQRT2;
const SINGLE: Layers = { octaves: 1, fade: 1 };

export function createNoise({ columns, rows, seed }: Lattice, { octaves, fade }: Layers = SINGLE): Noise {
  const strengths = Array.from({ length: octaves }, (_, octave) => fade ** octave);
  const total = strengths.reduce((sum, strength) => sum + strength, 0);
  return strengths.map((strength, octave) => {
    const finer = 2 ** octave;
    const lattice = { columns: columns * finer, rows: rows * finer, seed: seed + octave };
    return { lattice, slopes: drawSlopes(lattice, (strength / total) * FULL_RANGE) };
  });
}

export function readRows(noise: Noise, pixels: number): Rows {
  const strip = new Float64Array(pixels);
  const middles = { count: pixels, start: 0.5 };
  const adders = noise.map(({ lattice, slopes }) =>
    createRowAdder(lattice, slopes, {
      across: spreadOver(lattice.columns, middles),
      down: spreadOver(lattice.rows, middles),
    }),
  );
  return (row) => {
    strip.fill(0);
    for (const addRow of adders) {
      addRow(strip, row);
    }
    return strip;
  };
}
