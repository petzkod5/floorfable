import { itemAt } from "../item-at.ts";
import { PAVERS, SURFACES } from "../materials.ts";
import { drawMany } from "./chance.ts";
import { createCloud, createNoise, mix, rampBetween, weave } from "./noise.ts";
import { blend, paintFrom, shade } from "./paint.ts";
import type { Paint, Pattern } from "./paint.ts";
import { pieceAt } from "./pieces.ts";

type Stone = { paint: Paint; height: number; lean: { x: number; y: number } };

const QUARRY = ["#b9a78a", "#ab9a82", "#c0b094", "#a59178", "#b3a48f", "#bba385"].map((hex) => paintFrom(hex));
const DEEP = paintFrom("#6f6253");
const SAND = paintFrom("#7d705d");

export function createPaving(): Pattern {
  const { meters } = SURFACES.paving;
  const stones = drawStones(PAVERS.columns * PAVERS.rows);
  const wear = createCloud({ columns: 40, rows: 40, seed: 101 }, { octaves: 3, fade: 0.6 });
  const cloud = weave(
    createCloud({ columns: 14, rows: 14, seed: 105 }, { octaves: 5, fade: 0.75 }),
    createCloud({ columns: 10, rows: 10, seed: 110 }, { octaves: 5, fade: 0.75 }),
  );
  const grit = createNoise({ columns: 400, rows: 400, seed: 116 });

  return (x, y) => {
    const { index, fromMiddle, toEdge } = pieceAt(PAVERS, meters, x, y);
    const { paint, height, lean } = itemAt(stones, index);
    const clouded = cloud(x, y);
    const grain = grit(x, y);
    const top = rampBetween(0.002, 0.009, toEdge + wear(x, y) * 0.005);
    const face = blend(paint, DEEP, 0.16 + clouded * 0.9 + grain * 0.18);
    const surface = height + fromMiddle.x * lean.x + fromMiddle.y * lean.y + clouded * 0.002;
    return {
      paint: blend(shade(SAND, 1 + grain * 0.25), face, top),
      height: top * (0.003 + surface) + grain * 0.00015,
    };
  };
}

function drawStones(count: number): Stone[] {
  const kinds = drawMany(count, 121);
  const lights = drawMany(count, 122);
  const heights = drawMany(count, 123);
  const leansAcross = drawMany(count, 124);
  const leansDown = drawMany(count, 125);
  return kinds.map((kind, index) => ({
    paint: shade(itemAt(QUARRY, Math.floor(kind * QUARRY.length)), mix(0.88, 1.1, itemAt(lights, index))),
    height: itemAt(heights, index) * 0.001,
    lean: { x: mix(-0.02, 0.02, itemAt(leansAcross, index)), y: mix(-0.02, 0.02, itemAt(leansDown, index)) },
  }));
}
