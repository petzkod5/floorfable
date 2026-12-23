import { createChance } from "./chance.ts";

export type Noise = (x: number, y: number) => number;
export type Lattice = { columns: number; rows: number; seed: number };
export type Layers = { octaves: number; fade: number };

const FULL_RANGE = Math.SQRT2;

export function createNoise({ columns, rows, seed }: Lattice): Noise {
  const { across, down } = drawSlopes(columns * rows, seed);

  function pull(index: number, x: number, y: number): number {
    return (across[index] ?? 0) * x + (down[index] ?? 0) * y;
  }

  return (x, y) => {
    const atColumn = wrap(x) * columns;
    const atRow = wrap(y) * rows;
    const column = Math.floor(atColumn);
    const row = Math.floor(atRow);
    const right = atColumn - column;
    const below = atRow - row;
    const nextColumn = column + 1 === columns ? 0 : column + 1;
    const start = row * columns;
    const nextStart = row + 1 === rows ? 0 : start + columns;
    const share = ease(right);
    const upper = mix(pull(start + column, right, below), pull(start + nextColumn, right - 1, below), share);
    const lower = mix(
      pull(nextStart + column, right, below - 1),
      pull(nextStart + nextColumn, right - 1, below - 1),
      share,
    );
    return mix(upper, lower, ease(below)) * FULL_RANGE;
  };
}

export function createCloud({ columns, rows, seed }: Lattice, { octaves, fade }: Layers): Noise {
  const layers = Array.from({ length: octaves }, (_, octave) => {
    const finer = 2 ** octave;
    return {
      noise: createNoise({ columns: columns * finer, rows: rows * finer, seed: seed + octave }),
      strength: fade ** octave,
    };
  });
  const total = layers.reduce((sum, { strength }) => sum + strength, 0);
  return (x, y) => {
    let sum = 0;
    for (const { noise, strength } of layers) {
      sum += noise(x, y) * strength;
    }
    return sum / total;
  };
}

export function weave(straight: Noise, slanted: Noise): Noise {
  return (x, y) => (straight(x, y) + slanted(x + y, y - x)) * Math.SQRT1_2;
}

export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

export function rampBetween(low: number, high: number, value: number): number {
  const share = Math.min(Math.max((value - low) / (high - low), 0), 1);
  return share * share * (3 - 2 * share);
}

function drawSlopes(count: number, seed: number): { across: Float32Array; down: Float32Array } {
  const chance = createChance(seed);
  const across = new Float32Array(count);
  const down = new Float32Array(count);
  for (let index = 0; index < count; index++) {
    const angle = chance() * Math.PI * 2;
    across[index] = Math.cos(angle);
    down[index] = Math.sin(angle);
  }
  return { across, down };
}

function wrap(value: number): number {
  return value - Math.floor(value);
}

function ease(share: number): number {
  return share * share * share * (share * (share * 6 - 15) + 10);
}
