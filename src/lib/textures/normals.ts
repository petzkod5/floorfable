import type { Pixels } from "./pixels.ts";

type Ground = { heights: Float32Array; pixels: number; metersPerPixel: number };
type Neighbours = { above: Float32Array; here: Float32Array; below: Float32Array };

export function findNormals({ heights, pixels, metersPerPixel }: Ground): Pixels {
  const normal = new Uint8Array(heights.length * 4);
  const rowOf = (row: number): Float32Array => heights.subarray(row * pixels, (row + 1) * pixels);
  for (let row = 0; row < pixels; row++) {
    const neighbours = {
      above: rowOf(row === 0 ? pixels - 1 : row - 1),
      here: rowOf(row),
      below: rowOf(row + 1 === pixels ? 0 : row + 1),
    };
    const start = row * pixels * 4;
    slopeRow(new Uint8ClampedArray(normal.buffer, start, pixels * 4), neighbours, 0.5 / metersPerPixel);
  }
  return normal;
}

function slopeRow(bytes: Uint8ClampedArray, { above, here, below }: Neighbours, steepness: number): void {
  const last = here.length - 1;
  for (let column = 0; column <= last; column++) {
    const left = heightAt(here, column === 0 ? last : column - 1);
    const right = heightAt(here, column === last ? 0 : column + 1);
    const x = (left - right) * steepness;
    const y = (heightAt(above, column) - heightAt(below, column)) * steepness;
    const halfUp = 0.5 / Math.sqrt(x * x + y * y + 1);
    bytes[column * 4] = (x * halfUp + 0.5) * 255;
    bytes[column * 4 + 1] = (y * halfUp + 0.5) * 255;
    bytes[column * 4 + 2] = (halfUp + 0.5) * 255;
    bytes[column * 4 + 3] = 255;
  }
}

function heightAt(heights: Float32Array, column: number): number {
  return heights[column] ?? 0;
}
