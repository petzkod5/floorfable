import type { Triple } from "./chart.ts";
import { trianglesInTheWay } from "./home-tracer.ts";
import type { Shapes } from "./home-tracer.ts";
import { QuickSearch } from "./quick-search.ts";

export type ChangedPart = { shapes: Shapes; isChanged: (surface: number) => boolean };
export type Box = { low: Triple; high: Triple };

const NUMBERS_IN_TRIANGLE = 9;
const AXES = [0, 1, 2] as const;

export class Changes {
  private readonly search: QuickSearch;
  private readonly box: Box;

  constructor(parts: ChangedPart[]) {
    const corners = Float32Array.from(parts.flatMap((part) => cornersOfChanged(part)));
    const triangles = Array.from({ length: corners.length / NUMBERS_IN_TRIANGLE }, (_, triangle) => triangle);
    this.search = new QuickSearch(corners, triangles);
    this.box = boxAround(corners);
  }

  isClear(from: Triple, toward: Triple, distance = Infinity): boolean {
    return this.search.isClear(from, toward, distance);
  }

  isApartFrom({ low, high }: Box): boolean {
    return AXES.some((axis) => low[axis] > this.box.high[axis] || high[axis] < this.box.low[axis]);
  }
}

function cornersOfChanged({ shapes, isChanged }: ChangedPart): number[] {
  return trianglesInTheWay(shapes)
    .filter((triangle) => isChanged(shapes.surfaceOf[triangle] ?? 0))
    .flatMap((triangle) => [
      ...shapes.corners.subarray(triangle * NUMBERS_IN_TRIANGLE, (triangle + 1) * NUMBERS_IN_TRIANGLE),
    ]);
}

function boxAround(corners: Float32Array): Box {
  const low: Triple = [Infinity, Infinity, Infinity];
  const high: Triple = [-Infinity, -Infinity, -Infinity];
  for (let corner = 0; corner < corners.length; corner += 3) {
    for (const axis of AXES) {
      low[axis] = Math.min(low[axis], corners[corner + axis] ?? 0);
      high[axis] = Math.max(high[axis], corners[corner + axis] ?? 0);
    }
  }
  return { low, high };
}
