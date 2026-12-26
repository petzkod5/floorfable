import { ATLAS_SIZE, SPOTS, spotIn } from "./chart.ts";
import type { Chart } from "./chart.ts";
import type { Links, Point, Points } from "./find-points.ts";

const ROUNDS = 2;
const COLORS = [0, 1, 2] as const;

export function smoothLight(light: Float32Array, { list, links }: Points): Float32Array {
  let smoothed = light;
  for (let round = 0; round < ROUNDS; round++) {
    for (const [linked, step] of [
      [links.right, 1],
      [links.below, ATLAS_SIZE],
    ] as const) {
      smoothed = mixNeighbours(smoothed, list, linked, step);
    }
  }
  return smoothed;
}

function mixNeighbours(light: Float32Array, list: Points["list"], linked: Links["right"], step: number): Float32Array {
  const mixed = Float32Array.from(light);
  for (const { spot } of list) {
    const before = linked[spot - step] ?? 0;
    const after = linked[spot] ?? 0;
    for (const color of COLORS) {
      const at = (place: number): number => light[place * 4 + color] ?? 0;
      mixed[spot * 4 + color] =
        (2 * at(spot) + before * at(spot - step) + after * at(spot + step)) / (2 + before + after);
    }
  }
  return mixed;
}

export function fillGaps(light: Float32Array, charts: Chart[], known: Point[]): void {
  const isKnown = new Uint8Array(SPOTS);
  for (const { spot } of known) {
    isKnown[spot] = 1;
  }
  for (const chart of charts) {
    let gaps = spotsOf(chart).filter((spot) => isKnown[spot] === 0);
    while (gaps.length > 0) {
      const filled = gaps.filter((spot) => fillFromNeighbours(light, spot, neighboursOf(chart, spot), isKnown));
      for (const spot of filled) {
        isKnown[spot] = 1;
      }
      gaps = filled.length > 0 ? gaps.filter((spot) => isKnown[spot] === 0) : [];
    }
  }
}

export function spotsOf(chart: Chart): number[] {
  const { columns, rows } = chart;
  return Array.from({ length: columns * rows }, (_, index) =>
    spotIn(chart, index % columns, Math.floor(index / columns)),
  );
}

function neighboursOf({ left, top, columns, rows }: Chart, spot: number): number[] {
  const column = (spot % ATLAS_SIZE) - left;
  const row = Math.floor(spot / ATLAS_SIZE) - top;
  return [
    ...(column > 0 ? [spot - 1] : []),
    ...(column < columns - 1 ? [spot + 1] : []),
    ...(row > 0 ? [spot - ATLAS_SIZE] : []),
    ...(row < rows - 1 ? [spot + ATLAS_SIZE] : []),
  ];
}

function fillFromNeighbours(light: Float32Array, spot: number, neighbours: number[], isKnown: Uint8Array): boolean {
  const known = neighbours.filter((neighbour) => isKnown[neighbour] === 1);
  for (const color of COLORS) {
    const sum = known.reduce((total, neighbour) => total + (light[neighbour * 4 + color] ?? 0), 0);
    light[spot * 4 + color] = sum / Math.max(1, known.length);
  }
  return known.length > 0;
}
