import { itemAt } from "../item-at.ts";
import { SHINGLES, SURFACES } from "../materials.ts";
import { drawMany } from "./chance.ts";
import { createCloud, createNoise, mix, rampBetween } from "./noise.ts";
import { blend, paintFrom, shade } from "./paint.ts";
import type { Pattern } from "./paint.ts";
import { pieceAt } from "./pieces.ts";

const SLATE = paintFrom("#646c72");
const WEATHERED = paintFrom("#7b7f80");
const GAP = paintFrom("#2b2f33");
const THICKNESS = 0.005;

export function createShingles(): Pattern {
  const { meters } = SURFACES.shingles;
  const count = SHINGLES.columns * SHINGLES.rows;
  const lights = drawMany(count, 201);
  const wears = drawMany(count, 202);
  const cloud = createCloud({ columns: 12, rows: 12, seed: 203 }, { octaves: 4, fade: 0.6 });
  const grit = createNoise({ columns: 420, rows: 420, seed: 208 });
  const depth = meters / SHINGLES.rows;

  return (x, y) => {
    const { index, fromMiddle, toEdge } = pieceAt(SHINGLES, meters, x, y);
    const upSlope = fromMiddle.y / depth + 0.5;
    const grain = grit(x, y);
    const body = blend(SLATE, WEATHERED, itemAt(wears, index) * 0.6 + cloud(x, y) * 0.3);
    const lit = shade(body, mix(0.84, 1.12, itemAt(lights, index)) + grain * 0.16);
    const top = rampBetween(0.0015, 0.005, toEdge);
    return {
      paint: blend(GAP, lit, top),
      height: top * THICKNESS * (1 - upSlope * 0.8) + grain * 0.0002,
    };
  };
}
