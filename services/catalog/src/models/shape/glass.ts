import { RefusedModelError } from "./refused-model-error.ts";
import type { Corner, Shape, Triangle } from "./shape.ts";

export type Surfaces = { solid: Shape; glass: Shape | null };

const BITS = 8;

export function splitGlass(shape: Shape, marks: string | null): Surfaces {
  if (marks === null) {
    return { solid: shape, glass: null };
  }
  const bytes = Buffer.from(marks, "base64");
  if (bytes.length !== Math.ceil(shape.triangles.length / BITS)) {
    throw new RefusedModelError("The marks for its glass belong to another shape.");
  }
  const isGlass = (triangle: number): boolean =>
    Math.floor((bytes[Math.floor(triangle / BITS)] ?? 0) / 2 ** (triangle % BITS)) % 2 === 1;
  const glass = shape.triangles.filter((_, index) => isGlass(index));
  const solid = shape.triangles.filter((_, index) => !isGlass(index));
  return glass.length === 0
    ? { solid: shape, glass: null }
    : { solid: withOwnCorners(shape, solid), glass: withOwnCorners(shape, glass) };
}

function withOwnCorners({ corners }: Shape, triangles: readonly Triangle[]): Shape {
  const places = new Map<number, number>();
  const kept: Corner[] = [];
  const placeOf = (index: number): number => {
    const corner = corners[index];
    const known = places.get(index);
    if (known !== undefined || corner === undefined) {
      return known ?? 0;
    }
    places.set(index, kept.length);
    return kept.push(corner) - 1;
  };
  return {
    triangles: triangles.map(([first, second, third]) => [placeOf(first), placeOf(second), placeOf(third)]),
    corners: kept,
  };
}
