import { CLOTH_THREADS } from "../reliefs.ts";
import { createNoise, readRows } from "./noise.ts";
import type { ReliefPattern } from "./paint-relief.ts";
import { valueAt } from "./strips.ts";

const THREAD_HEIGHT = 0.003;
const DIP = 0.75;

export function createCloth(pixels: number): ReliefPattern {
  const fuzz = readRows(createNoise({ columns: 150, rows: 150, seed: 211 }), pixels);
  const slack = readRows(createNoise({ columns: 9, rows: 9, seed: 213 }, { octaves: 2, fade: 0.5 }), pixels);

  return (row, { heights, roughness }) => {
    const down = threadAt(row, pixels);
    const strips = { fuzz: fuzz(row), slack: slack(row) };
    for (let column = 0; column < pixels; column++) {
      const across = threadAt(column, pixels);
      const isUpright = (across.index + down.index) % 2 === 0;
      const top = isUpright ? crown(across.round, down.round) : crown(down.round, across.round);
      const raised = top * (1 + valueAt(strips.slack, column) * 0.3) + valueAt(strips.fuzz, column) * 0.12;
      heights[column] = raised * THREAD_HEIGHT;
      roughness[column] = 0.98 - top * 0.1;
    }
  };
}

function threadAt(pixel: number, pixels: number): { index: number; round: number } {
  const place = ((pixel + 0.5) / pixels) * CLOTH_THREADS;
  const index = Math.floor(place);
  const fromMiddle = (place - index) * 2 - 1;
  return { index, round: 1 - fromMiddle * fromMiddle };
}

function crown(acrossThread: number, alongThread: number): number {
  return acrossThread * (1 - DIP + DIP * alongThread);
}
