import type { Affine } from "./affine.ts";
import { RefusedModelError } from "./refused-model-error.ts";
import { moveShape, sizeOf } from "./shape.ts";
import type { Shape } from "./shape.ts";

const COSINES = [1, 0, -1, 0];
const SINES = [0, 1, 0, -1];

export function turnShape(shape: Shape, quarterTurns: number): Shape {
  const { x: width, z: depth } = sizeOf(shape);
  if (!(width > 0 && depth > 0)) {
    throw new RefusedModelError("The shape is flat.");
  }
  const swapsSides = quarterTurns % 2 === 1;
  return moveShape(shape, turnAndStretch(quarterTurns, swapsSides ? width / depth : 1));
}

function turnAndStretch(quarterTurns: number, stretch: number): Affine {
  const cosine = COSINES[quarterTurns] ?? 1;
  const sine = SINES[quarterTurns] ?? 0;
  return {
    x: { x: cosine * stretch, y: 0, z: -sine / stretch },
    y: { x: 0, y: 1, z: 0 },
    z: { x: sine * stretch, y: 0, z: cosine / stretch },
    origin: { x: 0, y: 0, z: 0 },
  };
}
