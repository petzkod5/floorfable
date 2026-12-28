import type { Vector } from "./affine.ts";
import { RefusedModelError } from "./refused-model-error.ts";
import { boundsOf, sizeOf } from "./shape.ts";
import type { Shape } from "./shape.ts";

const SIZE_TOLERANCE = 0.02;
const PLACE_TOLERANCE_M = 0.01;

export function checkShape(shape: Shape, allowedSizes: readonly Vector[]): void {
  const size = sizeOf(shape);
  if (!allowedSizes.some((allowed) => isClose(size, allowed))) {
    const [first] = allowedSizes;
    throw new RefusedModelError(
      `It is ${describeSize(size)}, over 2% off the true size${first ? `, ${describeSize(first)}` : ""}.`,
    );
  }
  const { min, max } = boundsOf(shape);
  if (!(Math.abs(min.y) <= PLACE_TOLERANCE_M)) {
    throw new RefusedModelError(`It stands ${toCm(Math.abs(min.y))} cm ${min.y > 0 ? "above" : "below"} the floor.`);
  }
  const offCentre = Math.max(Math.abs(min.x + max.x), Math.abs(min.z + max.z)) / 2;
  if (!(offCentre <= PLACE_TOLERANCE_M)) {
    throw new RefusedModelError(`It is ${toCm(offCentre)} cm off its centre.`);
  }
}

function isClose(size: Vector, wanted: Vector): boolean {
  return (["x", "y", "z"] as const).every((axis) => Math.abs(size[axis] / wanted[axis] - 1) <= SIZE_TOLERANCE);
}

function describeSize({ x, y, z }: Vector): string {
  return `${toCm(x)} cm wide, ${toCm(z)} deep and ${toCm(y)} high`;
}

function toCm(metres: number): number {
  return Math.round(metres * 1000) / 10;
}
