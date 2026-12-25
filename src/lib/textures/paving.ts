import { itemAt } from "../item-at.ts";
import { PAVERS, SURFACES } from "../materials.ts";
import { drawMany } from "./chance.ts";
import { mix, rampBetween } from "./mix.ts";
import { createNoise, readRows } from "./noise.ts";
import { blendIn, coatPieces, layOver, paintFrom, shade, splitChannels } from "./paint.ts";
import type { Colors, Paint, Pattern } from "./paint.ts";
import { layPieces } from "./pieces.ts";
import { valueAt } from "./strips.ts";
import type { Strip } from "./strips.ts";
import { weave } from "./weave.ts";

type Strips = Record<"depths" | "tops" | "sandLights", Strip>;
type Stone = { paint: Paint; height: number; lean: { x: number; y: number } };

const QUARRY = ["#b9a78a", "#ab9a82", "#c0b094", "#a59178", "#b3a48f", "#bba385"].map((hex) => paintFrom(hex));
const DEEP = paintFrom("#6f6253");
const SAND = paintFrom("#7d705d");

export function createPaving(pixels: number): Pattern {
  const pavers = layPieces(PAVERS, SURFACES.paving.meters, pixels);
  const stones = drawStones(PAVERS.columns * PAVERS.rows);
  const paints = splitChannels(stones.map(({ paint }) => paint));
  const wear = readRows(createNoise({ columns: 40, rows: 40, seed: 101 }, { octaves: 3, fade: 0.6 }), pixels);
  const cloud = weave(
    createNoise({ columns: 14, rows: 14, seed: 105 }, { octaves: 5, fade: 0.75 }),
    createNoise({ columns: 10, rows: 10, seed: 110 }, { octaves: 5, fade: 0.75 }),
    pixels,
  );
  const grit = readRows(createNoise({ columns: 400, rows: 400, seed: 116 }), pixels);
  const strips = {
    depths: new Float64Array(pixels),
    tops: new Float64Array(pixels),
    sandLights: new Float64Array(pixels),
  };

  return (row, { colors, heights, roughness }) => {
    const { indexes, fromMiddle, toEdges } = pavers(row);
    const noises = { wear: wear(row), cloud: cloud(row), grit: grit(row) };
    for (let column = 0; column < pixels; column++) {
      const { height, lean } = itemAt(stones, indexes[column] ?? 0);
      const clouded = valueAt(noises.cloud, column);
      const grain = valueAt(noises.grit, column);
      const top = rampBetween(0.002, 0.009, valueAt(toEdges, column) + valueAt(noises.wear, column) * 0.005);
      const surface = height + valueAt(fromMiddle.x, column) * lean.x + fromMiddle.y * lean.y + clouded * 0.002;
      strips.depths[column] = 0.16 + clouded * 0.9 + grain * 0.18;
      strips.tops[column] = top;
      strips.sandLights[column] = 1 + grain * 0.25;
      roughness[column] = mix(1, 0.86 + clouded * 0.1, top);
      heights[column] = top * (0.003 + surface) + grain * 0.00015;
    }
    coatPieces(colors, paints, indexes);
    weather(colors, strips);
  };
}

function weather(colors: Colors, { depths, tops, sandLights }: Strips): void {
  blendIn(colors, DEEP, depths);
  layOver(colors, { paint: SAND, lights: sandLights, tops });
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
