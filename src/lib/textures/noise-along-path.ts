import { ease } from "./lattice.ts";
import type { Slopes } from "./lattice.ts";
import { mix } from "./mix.ts";
import type { Noise } from "./noise.ts";
import { valueAt } from "./strips.ts";
import type { Strip } from "./strips.ts";

export type Path = { x: Strip; y: Strip };
type Stops = { cells: Int32Array; nextCells: Int32Array; offsets: Strip; shares: Strip };
type Corners = { slopes: Slopes; across: Stops; down: Stops };

export function readAlongPath(noise: Noise, pixels: number): (path: Path, length: number) => Strip {
  const strip = new Float64Array(pixels);
  const across = createStops(pixels);
  const down = createStops(pixels);
  return ({ x, y }, length) => {
    strip.fill(0);
    for (const { lattice, slopes } of noise) {
      findStops(across, x, { cells: lattice.columns, step: 1, length });
      findStops(down, y, { cells: lattice.rows, step: lattice.columns, length });
      addBetweenCorners(strip, { slopes, across, down }, length);
    }
    return strip;
  };
}

function createStops(pixels: number): Stops {
  return {
    cells: new Int32Array(pixels),
    nextCells: new Int32Array(pixels),
    offsets: new Float64Array(pixels),
    shares: new Float64Array(pixels),
  };
}

function findStops(
  stops: Stops,
  places: Strip,
  { cells, step, length }: { cells: number; step: number; length: number },
): void {
  for (let index = 0; index < length; index++) {
    const place = valueAt(places, index);
    const at = (place - Math.floor(place)) * cells;
    const cell = Math.floor(at);
    const offset = at - cell;
    stops.cells[index] = cell * step;
    stops.nextCells[index] = cell + 1 === cells ? 0 : (cell + 1) * step;
    stops.offsets[index] = offset;
    stops.shares[index] = ease(offset);
  }
}

function addBetweenCorners(strip: Strip, { slopes, across, down }: Corners, length: number): void {
  for (let index = 0; index < length; index++) {
    const left = across.cells[index] ?? 0;
    const right = across.nextCells[index] ?? 0;
    const upper = down.cells[index] ?? 0;
    const lower = down.nextCells[index] ?? 0;
    const x = valueAt(across.offsets, index);
    const y = valueAt(down.offsets, index);
    const share = valueAt(across.shares, index);
    const above = mix(pull(slopes, upper + left, x, y), pull(slopes, upper + right, x - 1, y), share);
    const below = mix(pull(slopes, lower + left, x, y - 1), pull(slopes, lower + right, x - 1, y - 1), share);
    strip[index] = valueAt(strip, index) + mix(above, below, valueAt(down.shares, index));
  }
}

function pull({ across, down }: Slopes, corner: number, x: number, y: number): number {
  return valueAt(across, corner) * x + valueAt(down, corner) * y;
}
