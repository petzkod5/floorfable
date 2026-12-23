import { itemAt } from "../item-at.ts";
import { FLOOR_TILES, SURFACES } from "../materials.ts";
import { drawMany } from "./chance.ts";
import { createCloud, createNoise, mix, rampBetween, weave } from "./noise.ts";
import type { Noise } from "./noise.ts";
import { blend, paintFrom, shade } from "./paint.ts";
import type { Pattern } from "./paint.ts";
import { pieceAt } from "./pieces.ts";

const PALE = paintFrom("#cfd4d2");
const DEEP = paintFrom("#a3acac");
const VEIN = paintFrom("#eef0ed");
const GROUT = paintFrom("#7f8583");

export function createTile(): Pattern {
  const { meters } = SURFACES.tile;
  const lights = drawMany(FLOOR_TILES.columns * FLOOR_TILES.rows, 41);
  const cloud = weave(
    createCloud({ columns: 11, rows: 11, seed: 42 }, { octaves: 5, fade: 0.72 }),
    createCloud({ columns: 8, rows: 8, seed: 47 }, { octaves: 5, fade: 0.72 }),
  );
  const findVein = createVeins();
  const speckle = createNoise({ columns: 420, rows: 420, seed: 52 });

  return (x, y) => {
    const { index, toEdge } = pieceAt(FLOOR_TILES, meters, x, y);
    const clouded = cloud(x, y);
    const grain = speckle(x, y);
    const depth = 0.42 + clouded * 0.95 + grain * 0.08;
    const stone = blend(blend(PALE, DEEP, depth), VEIN, findVein(x, y) * 0.25);
    const top = rampBetween(0.001, 0.0035, toEdge);
    return {
      paint: blend(GROUT, shade(stone, mix(0.95, 1.05, itemAt(lights, index))), top),
      height: top * 0.0009 + clouded * 0.0003 + grain * 0.000015,
    };
  };
}

function createVeins(): Noise {
  const drift = createCloud({ columns: 6, rows: 6, seed: 55 }, { octaves: 5, fade: 0.6 });
  const path = createCloud({ columns: 5, rows: 5, seed: 59 }, { octaves: 3, fade: 0.5 });
  const presence = createNoise({ columns: 7, rows: 7, seed: 63 });
  return (x, y) => {
    const bend = drift(x, y) * 0.12;
    const thinness = 1 - Math.min(Math.abs(path(x + bend, y - bend)) * 14, 1);
    return thinness ** 2 * rampBetween(-0.1, 0.5, presence(x, y));
  };
}
