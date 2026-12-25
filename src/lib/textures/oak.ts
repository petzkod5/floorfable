import { itemAt } from "../item-at.ts";
import { OAK_BOARDS, SURFACES } from "../materials.ts";
import { drawMany } from "./chance.ts";
import { mix, rampBetween } from "./mix.ts";
import { readAlongPath } from "./noise-along-path.ts";
import { createNoise, readRows } from "./noise.ts";
import { blend, blendIn, coatPieces, paintFrom, shadeBy, splitChannels } from "./paint.ts";
import type { Colors, Pattern } from "./paint.ts";
import { layPieces } from "./pieces.ts";
import type { PieceRow } from "./pieces.ts";
import { valueAt } from "./strips.ts";
import type { Rows, Strip } from "./strips.ts";

type Log = { heart: number; depth: number; rise: number; light: number; warmth: number };
type Strips = Record<"darkness" | "lights" | "gaps", Strip>;
type GrainRows = (row: number, boards: PieceRow) => Strip;

const PALE = paintFrom("#d8b98f");
const HONEY = paintFrom("#d3a873");
const DARK = paintFrom("#94683f");
const GAP = paintFrom("#3d2a1a");
const RINGS_PER_METER = 95;

export function createOak(pixels: number): Pattern {
  const boards = layPieces(OAK_BOARDS, SURFACES.oak.meters, pixels);
  const logs = drawLogs(OAK_BOARDS.columns * OAK_BOARDS.rows);
  const paints = splitChannels(logs.map(({ warmth }) => blend(PALE, HONEY, warmth)));
  const findGrain = createGrain(logs, pixels);
  const findPores = createPores(pixels);
  const fibre = readRows(createNoise({ columns: 24, rows: 420, seed: 21 }), pixels);
  const streak = readRows(createNoise({ columns: 3, rows: 64, seed: 22 }, { octaves: 2, fade: 0.5 }), pixels);
  const strips = {
    darkness: new Float64Array(pixels),
    lights: new Float64Array(pixels),
    gaps: new Float64Array(pixels),
  };

  return (row, { colors, heights, roughness }) => {
    const laid = boards(row);
    const noises = { grain: findGrain(row, laid), pore: findPores(row), fibre: fibre(row), streak: streak(row) };
    for (let column = 0; column < pixels; column++) {
      const grain = valueAt(noises.grain, column);
      const fibres = valueAt(noises.fibre, column);
      const pores = valueAt(noises.pore, column) * mix(0.35, 1, grain);
      const top = rampBetween(0.0003, 0.0022, valueAt(laid.toEdges, column));
      strips.darkness[column] =
        0.12 + grain * 0.34 + valueAt(noises.streak, column) * 0.3 + fibres * 0.12 + pores * 0.3;
      strips.lights[column] = itemAt(logs, laid.indexes[column] ?? 0).light;
      strips.gaps[column] = 1 - mix(0.35, 1, top);
      roughness[column] = mix(0.85, 0.48 + grain * 0.12 + pores * 0.16, top);
      heights[column] = top * 0.0006 - grain * 0.00004 - pores * 0.00008 + fibres * 0.00002;
    }
    coatPieces(colors, paints, laid.indexes);
    darken(colors, strips);
  };
}

function darken(colors: Colors, { darkness, lights, gaps }: Strips): void {
  blendIn(colors, DARK, darkness);
  shadeBy(colors, lights);
  blendIn(colors, GAP, gaps);
}

function createPores(pixels: number): Rows {
  const pore = readAlongPath(createNoise({ columns: 70, rows: 330, seed: 25 }), pixels);
  const scatter = readRows(createNoise({ columns: 14, rows: 60, seed: 26 }), pixels);
  const scattered = {
    x: Float64Array.from({ length: pixels }, (_, column) => (column + 0.5) / pixels),
    y: new Float64Array(pixels),
  };
  const pores = new Float64Array(pixels);
  return (row) => {
    const scatters = scatter(row);
    for (let column = 0; column < pixels; column++) {
      scattered.y[column] = (row + 0.5) / pixels + valueAt(scatters, column) * 0.006;
    }
    const strengths = pore(scattered, pixels);
    for (let column = 0; column < pixels; column++) {
      pores[column] = rampBetween(0.15, 0.7, valueAt(strengths, column));
    }
    return pores;
  };
}

function createGrain(logs: Log[], pixels: number): GrainRows {
  const wander = readRows(createNoise({ columns: 3, rows: 16, seed: 11 }, { octaves: 3, fade: 0.5 }), pixels);
  const swell = readRows(createNoise({ columns: 2, rows: 8, seed: 15 }), pixels);
  const grain = new Float64Array(pixels);

  return (row, { indexes, fromMiddle }) => {
    const wanders = wander(row);
    const swells = swell(row);
    for (let column = 0; column < pixels; column++) {
      const { heart, depth, rise } = itemAt(logs, indexes[column] ?? 0);
      const across = fromMiddle.y - heart + valueAt(wanders, column) * 0.028;
      const below = depth + valueAt(fromMiddle.x, column) * rise + valueAt(swells, column) * 0.04;
      const squaredDistance = across * across + below * below;
      const ring = Math.sqrt(squaredDistance) * RINGS_PER_METER;
      const age = ring - Math.floor(ring);
      grain[column] = age * age * (1 - rampBetween(0.82, 1, age));
    }
    return grain;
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
