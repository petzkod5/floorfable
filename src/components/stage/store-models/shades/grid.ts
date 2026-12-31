import { Vector3 } from "three";
import type { Box3 } from "three";

export type Cell = [number, number, number];

const MOST_ALONG_A_SIDE = 128;
const MOST_IN_ALL = 250_000;
const EMPTY_AROUND = 2;

export class Grid {
  readonly cell: number;
  readonly counts: Cell;
  readonly steps: Cell;
  readonly length: number;
  readonly inner: number[];
  private readonly start: Vector3;

  constructor({ min, max }: Box3) {
    const size = max.clone().sub(min);
    const longest = Math.max(...size.toArray());
    this.cell = Math.max(longest / MOST_ALONG_A_SIDE, Math.cbrt((size.x * size.y * size.z) / MOST_IN_ALL));
    this.start = min.clone().subScalar(EMPTY_AROUND * this.cell);
    const [across, up, deep] = size.toArray().map((side) => Math.floor(side / this.cell) + 1 + 2 * EMPTY_AROUND);
    this.counts = [across ?? 0, up ?? 0, deep ?? 0];
    this.steps = [1, this.counts[0], this.counts[0] * this.counts[1]];
    this.length = this.counts[0] * this.counts[1] * this.counts[2];
    this.inner = Array.from({ length: this.length }, (_, index) => index).filter((index) => !this.isAtEdge(index));
  }

  indexAt({ x, y, z }: Vector3): number {
    const { start, cell, steps } = this;
    return (
      Math.floor((x - start.x) / cell) * steps[0] +
      Math.floor((y - start.y) / cell) * steps[1] +
      Math.floor((z - start.z) / cell) * steps[2]
    );
  }

  middleOf(index: number): Vector3 {
    const [x, y, z] = this.placeOf(index);
    return new Vector3(x + 0.5, y + 0.5, z + 0.5).multiplyScalar(this.cell).add(this.start);
  }

  private isAtEdge(index: number): boolean {
    return this.placeOf(index).some((place, axis) => place === 0 || place === (this.counts[axis] ?? 0) - 1);
  }

  private placeOf(index: number): Cell {
    const [across, up] = this.counts;
    return [index % across, Math.floor(index / across) % up, Math.floor(index / (across * up))];
  }
}
