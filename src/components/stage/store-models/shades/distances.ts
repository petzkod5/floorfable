import type { Grid } from "./grid.ts";

type Neighbour = { step: number; distance: number };

const ASIDE = [-1, 0, 1];

export function distancesTo(isGoal: (cell: number) => boolean, grid: Grid): Float32Array {
  const distances = Float32Array.from({ length: grid.length }, (_, cell) => (isGoal(cell) ? 0 : Infinity));
  const before = neighboursBefore(grid);
  const inner = grid.inner.filter((cell) => distances[cell] !== 0);
  for (const cell of inner) {
    shorten(distances, cell, before);
  }
  const after = before.map(({ step, distance }) => ({ step: -step, distance }));
  for (const cell of inner.toReversed()) {
    shorten(distances, cell, after);
  }
  return distances;
}

export function neighboursBefore({ steps }: Grid): Neighbour[] {
  return ASIDE.flatMap((x) =>
    ASIDE.flatMap((y) =>
      ASIDE.map((z) => ({ step: x * steps[0] + y * steps[1] + z * steps[2], distance: Math.hypot(x, y, z) })),
    ),
  ).filter(({ step }) => step < 0);
}

function shorten(distances: Float32Array, cell: number, neighbours: Neighbour[]): void {
  let shortest = distances[cell] ?? Infinity;
  for (const { step, distance } of neighbours) {
    shortest = Math.min(shortest, (distances[cell + step] ?? Infinity) + distance);
  }
  distances[cell] = shortest;
}
