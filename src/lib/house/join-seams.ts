import { centroidOf, distance, edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";

const CLOSE = 1e-6;

export function joinSeams(convexPieces: Spot[][]): Spot[][] {
  const corners = convexPieces.flat();
  return convexPieces.flatMap((piece) => {
    const outline = edgesOf(piece).flatMap((edge) => [edge.start, ...cornersOn(edge, corners)]);
    return outline.length === piece.length ? [piece] : fanOut(outline, centroidOf(piece));
  });
}

function cornersOn({ start, end }: Segment, corners: Spot[]): Spot[] {
  const length = distance(start, end);
  const along = { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
  const placed = corners
    .map((corner) => ({ corner, at: (corner.x - start.x) * along.x + (corner.z - start.z) * along.z }))
    .filter(({ corner, at }) => {
      const aside = (corner.x - start.x) * along.z - (corner.z - start.z) * along.x;
      return Math.abs(aside) < CLOSE && at > CLOSE && at < length - CLOSE;
    })
    .toSorted((first, second) => first.at - second.at);
  return placed.filter(({ at }, index) => at - (placed[index - 1]?.at ?? 0) > CLOSE).map(({ corner }) => corner);
}

function fanOut(outline: Spot[], middle: Spot): Spot[][] {
  return edgesOf(outline).map(({ start, end }) => [middle, start, end]);
}
