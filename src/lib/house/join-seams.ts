import { boundsOf, centroidOf, distance, edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { convexParts } from "./cut.ts";

const CLOSE = 1e-6;

export function joinSeams(pieces: Spot[][], cornersBeside: Spot[] = []): Spot[][] {
  const corners = [...pieces.flat(), ...cornersBeside];
  return pieces.flatMap((piece) => {
    const near = cornersNear(piece, corners);
    return withCorners(piece, near).length === piece.length
      ? [piece]
      : convexParts(piece).flatMap((part) => joinPart(part, near));
  });
}

function joinPart(part: Spot[], corners: Spot[]): Spot[][] {
  const outline = withCorners(part, corners);
  return outline.length === part.length ? [part] : fanOut(outline, centroidOf(part));
}

function cornersNear(piece: Spot[], corners: Spot[]): Spot[] {
  const { left, right, top, bottom } = boundsOf(piece);
  return corners.filter(({ x, z }) => x > left - CLOSE && x < right + CLOSE && z > top - CLOSE && z < bottom + CLOSE);
}

function withCorners(piece: Spot[], corners: Spot[]): Spot[] {
  return edgesOf(piece).flatMap((edge) => [edge.start, ...cornersOn(edge, corners)]);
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
