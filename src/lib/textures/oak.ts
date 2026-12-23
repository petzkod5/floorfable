import { itemAt } from "../item-at.ts";
import { OAK_BOARDS, SURFACES } from "../materials.ts";
import { drawMany } from "./chance.ts";
import { createCloud, createNoise, mix, rampBetween } from "./noise.ts";
import { blend, paintFrom, shade } from "./paint.ts";
import type { Pattern } from "./paint.ts";
import { pieceAt } from "./pieces.ts";
import type { Piece } from "./pieces.ts";

type Log = { heart: number; depth: number; rise: number; light: number; warmth: number };
type Grain = (x: number, y: number, fromMiddle: Piece["fromMiddle"], log: Log) => number;

const PALE = paintFrom("#d8b98f");
const HONEY = paintFrom("#d3a873");
const DARK = paintFrom("#94683f");
const GAP = paintFrom("#3d2a1a");
const RINGS_PER_METER = 95;

export function createOak(): Pattern {
  const { meters } = SURFACES.oak;
  const logs = drawLogs(OAK_BOARDS.columns * OAK_BOARDS.rows);
  const findGrain = createGrain();
  const fibre = createNoise({ columns: 24, rows: 420, seed: 21 });
  const streak = createCloud({ columns: 3, rows: 64, seed: 22 }, { octaves: 2, fade: 0.5 });
  const pore = createNoise({ columns: 70, rows: 330, seed: 25 });
  const scatter = createNoise({ columns: 14, rows: 60, seed: 26 });

  return (x, y) => {
    const { index, fromMiddle, toEdge } = pieceAt(OAK_BOARDS, meters, x, y);
    const log = itemAt(logs, index);
    const grain = findGrain(x, y, fromMiddle, log);
    const fibres = fibre(x, y);
    const pores = rampBetween(0.15, 0.7, pore(x, y + scatter(x, y) * 0.006)) * mix(0.35, 1, grain);
    const darkness = 0.12 + grain * 0.34 + streak(x, y) * 0.3 + fibres * 0.12 + pores * 0.3;
    const wood = shade(blend(blend(PALE, HONEY, log.warmth), DARK, darkness), log.light);
    const top = rampBetween(0.0003, 0.0022, toEdge);
    return {
      paint: blend(GAP, wood, mix(0.35, 1, top)),
      height: top * 0.0006 - grain * 0.00004 - pores * 0.00008 + fibres * 0.00002,
    };
  };
}

function createGrain(): Grain {
  const wander = createCloud({ columns: 3, rows: 16, seed: 11 }, { octaves: 3, fade: 0.5 });
  const swell = createNoise({ columns: 2, rows: 8, seed: 15 });

  return (x, y, fromMiddle, { heart, depth, rise }) => {
    const across = fromMiddle.y - heart + wander(x, y) * 0.028;
    const below = depth + fromMiddle.x * rise + swell(x, y) * 0.04;
    const ring = Math.hypot(across, below) * RINGS_PER_METER;
    const age = ring - Math.floor(ring);
    return age ** 2 * (1 - rampBetween(0.82, 1, age));
  };
}

function drawLogs(count: number): Log[] {
  const hearts = drawMany(count, 31);
  const depths = drawMany(count, 32);
  const rises = drawMany(count, 33);
  const lights = drawMany(count, 34);
  const warmths = drawMany(count, 35);
  return hearts.map((heart, index) => ({
    heart: mix(-0.13, 0.13, heart),
    depth: mix(0.02, 0.08, itemAt(depths, index)),
    rise: mix(-0.08, 0.08, itemAt(rises, index)),
    light: mix(0.92, 1.05, itemAt(lights, index)),
    warmth: mix(0.15, 0.85, itemAt(warmths, index)),
  }));
}
