import { createRowAdder, spreadOver } from "./lattice.ts";
import { readRows } from "./noise.ts";
import type { Noise } from "./noise.ts";
import { valueAt } from "./strips.ts";
import type { Rows, Strip } from "./strips.ts";

type Slant = { straight: Strip; slanted: Strip; row: number };

export function weave(straight: Noise, slanted: Noise, pixels: number): Rows {
  const straightRows = readRows(straight, pixels);
  const turned = drawTurned(slanted, pixels);
  return (row) => {
    const strip = straightRows(row);
    addSlanted({ straight: strip, slanted: turned, row });
    return strip;
  };
}

function drawTurned(noise: Noise, pixels: number): Strip {
  const half = pixels / 2;
  const turned = new Float64Array(pixels * half);
  const [even, odd] = [0.5, 0].map((start) =>
    noise.map(({ lattice, slopes }) =>
      createRowAdder(lattice, slopes, {
        across: spreadOver(lattice.columns, { count: half, start }),
        down: spreadOver(lattice.rows, { count: pixels, start: 0 }),
      }),
    ),
  );
  for (let row = 0; row < pixels; row++) {
    const strip = turned.subarray(row * half, (row + 1) * half);
    for (const addRow of (row % 2 === 0 ? even : odd) ?? []) {
      addRow(strip, row);
    }
  }
  return turned;
}

function addSlanted({ straight, slanted, row }: Slant): void {
  const pixels = straight.length;
  const half = pixels / 2;
  for (let column = 0; column < pixels; column++) {
    const along = column + row + 1 < pixels ? column + row + 1 : column + row + 1 - pixels;
    const down = row < column ? row - column + pixels : row - column;
    const turned = valueAt(slanted, down * half + Math.floor(along / 2));
    straight[column] = (valueAt(straight, column) + turned) * Math.SQRT1_2;
  }
}
