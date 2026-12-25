import { FLOOR_TILES, SURFACES } from "../materials.ts";
import { drawMany } from "./chance.ts";
import { mix, rampBetween } from "./mix.ts";
import { readAlongPath } from "./noise-along-path.ts";
import { createNoise, readRows } from "./noise.ts";
import { blendIn, coat, paintFrom, shadeBy } from "./paint.ts";
import type { Colors, Pattern } from "./paint.ts";
import { layPieces } from "./pieces.ts";
import { valueAt } from "./strips.ts";
import type { Rows, Strip } from "./strips.ts";
import { weave } from "./weave.ts";

type Strips = Record<"depths" | "lights" | "gaps", Strip>;

const PALE = paintFrom("#cfd4d2");
const DEEP = paintFrom("#a3acac");
const VEIN = paintFrom("#eef0ed");
const GROUT = paintFrom("#7f8583");

export function createTile(pixels: number): Pattern {
  const tiles = layPieces(FLOOR_TILES, SURFACES.tile.meters, pixels);
  const tileLights = Float64Array.from(drawMany(FLOOR_TILES.columns * FLOOR_TILES.rows, 41), (light) =>
    mix(0.95, 1.05, light),
  );
  const cloud = weave(
    createNoise({ columns: 11, rows: 11, seed: 42 }, { octaves: 5, fade: 0.72 }),
    createNoise({ columns: 8, rows: 8, seed: 47 }, { octaves: 5, fade: 0.72 }),
    pixels,
  );
  const findVeins = createVeins(pixels);
  const speckle = readRows(createNoise({ columns: 420, rows: 420, seed: 52 }), pixels);
  const strips = {
    depths: new Float64Array(pixels),
    lights: new Float64Array(pixels),
    gaps: new Float64Array(pixels),
  };

  return (row, { colors, heights, roughness }) => {
    const { indexes, toEdges } = tiles(row);
    const noises = { cloud: cloud(row), speckle: speckle(row) };
    for (let column = 0; column < pixels; column++) {
      const clouded = valueAt(noises.cloud, column);
      const grain = valueAt(noises.speckle, column);
      const top = rampBetween(0.001, 0.0035, valueAt(toEdges, column));
      strips.depths[column] = 0.42 + clouded * 0.95 + grain * 0.08;
      strips.lights[column] = valueAt(tileLights, indexes[column] ?? 0);
      strips.gaps[column] = 1 - top;
      roughness[column] = mix(0.92, 0.36 + clouded * 0.08, top);
      heights[column] = top * 0.0009 + clouded * 0.0003 + grain * 0.000015;
    }
    colorTiles(colors, strips, findVeins(row));
  };
}

function colorTiles(colors: Colors, { depths, lights, gaps }: Strips, veins: Strip): void {
  coat(colors, PALE);
  blendIn(colors, DEEP, depths);
  blendIn(colors, VEIN, veins);
  shadeBy(colors, lights);
  blendIn(colors, GROUT, gaps);
}

function createVeins(pixels: number): Rows {
  const drift = readRows(createNoise({ columns: 6, rows: 6, seed: 55 }, { octaves: 5, fade: 0.6 }), pixels);
  const path = readAlongPath(createNoise({ columns: 5, rows: 5, seed: 59 }, { octaves: 3, fade: 0.5 }), pixels);
  const presence = readRows(createNoise({ columns: 7, rows: 7, seed: 63 }), pixels);
  const bent = { x: new Float64Array(pixels), y: new Float64Array(pixels) };
  const columns = new Int32Array(pixels);
  const strengths = new Float64Array(pixels);
  const veins = new Float64Array(pixels);

  function bendWhereShown(row: number): number {
    const drifts = drift(row);
    const presences = presence(row);
    let length = 0;
    for (let column = 0; column < pixels; column++) {
      const shown = rampBetween(-0.1, 0.5, valueAt(presences, column));
      if (shown > 0) {
        const bend = valueAt(drifts, column) * 0.12;
        bent.x[length] = (column + 0.5) / pixels + bend;
        bent.y[length] = (row + 0.5) / pixels - bend;
        columns[length] = column;
        strengths[length] = shown * 0.25;
        length += 1;
      }
    }
    return length;
  }

  return (row) => {
    const length = bendWhereShown(row);
    const paths = path(bent, length);
    veins.fill(0);
    for (let index = 0; index < length; index++) {
      const thinness = 1 - Math.min(Math.abs(valueAt(paths, index)) * 14, 1);
      veins[columns[index] ?? 0] = thinness * thinness * valueAt(strengths, index);
    }
    return veins;
  };
}
