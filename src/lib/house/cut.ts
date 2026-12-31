import { itemAt } from "../item-at.ts";
import { boundsOf, distance, edgesOf, spotBetween } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";

type Parts = Record<"inside" | "outside", Spot[][]>;
type Halves<Place> = { inside: Place[]; outside: Place[] };
type Meet<Place> = (from: Place, to: Place, share: number) => Place;

const TOO_SMALL = 1e-6;

export function cutOut(outline: Spot[], holes: Spot[][]): Spot[][] {
  const touching = holes.filter((hole) => mayTouch(outline, hole)).map((hole) => wound(hole));
  if (touching.length === 0) {
    return [outline];
  }
  let pieces = triangulate(outline);
  for (const hole of touching) {
    pieces = pieces.flatMap((piece) => divideAt(piece, hole).outside);
  }
  return pieces;
}

export function takeOut(convexPieces: Spot[][], outline: Spot[]): Parts {
  let outside = convexPieces;
  const inside: Spot[][] = [];
  for (const part of convexParts(outline)) {
    const divided = outside.map((piece) => divideAt(piece, part));
    inside.push(...divided.flatMap((one) => one.inside));
    outside = divided.flatMap((one) => one.outside);
  }
  return { inside, outside };
}

export function convexParts(outline: Spot[]): Spot[][] {
  const corners = wound(outline);
  const isConvex = corners.every((_, index) => signedArea(cornerAt(corners, index)) > -TOO_SMALL);
  return isConvex ? [corners] : triangulate(corners);
}

export function triangulate(outline: Spot[]): Spot[][] {
  const corners = [...wound(outline)];
  const triangles: Spot[][] = [];
  while (corners.length > 3) {
    const ear = corners.findIndex((_, index) => isEar(corners, index));
    const at = Math.max(ear, 0);
    triangles.push(cornerAt(corners, at));
    corners.splice(at, 1);
  }
  return [...triangles, corners].filter((triangle) => signedArea(triangle) > TOO_SMALL);
}

export function signedArea(corners: Spot[]): number {
  return corners.reduce((sum, start, index) => sum + cross(start, nextOf(corners, index)), 0) / 2;
}

export function wound(corners: Spot[]): Spot[] {
  return signedArea(corners) < 0 ? corners.toReversed() : corners;
}

function divideAt(piece: Spot[], hole: Spot[]): Parts {
  const kept: Spot[][] = [];
  let left = piece;
  for (const [index, start] of hole.entries()) {
    const { inside, outside } = splitAlong(left, start, nextOf(hole, index));
    if (signedArea(outside) > TOO_SMALL) {
      kept.push(outside);
    }
    if (signedArea(inside) <= TOO_SMALL) {
      return { inside: [], outside: [piece] };
    }
    left = inside;
  }
  return { inside: [left], outside: kept };
}

export function splitAlong(piece: Spot[], start: Spot, end: Spot): Halves<Spot> {
  return split(piece, (spot) => sideOf(spot, { start, end }), spotBetween);
}

export function split<Place>(piece: Place[], measure: (place: Place) => number, meet: Meet<Place>): Halves<Place> {
  const halves: Halves<Place> = { inside: [], outside: [] };
  const sides = piece.map((place) => measure(place));
  for (const [index, place] of piece.entries()) {
    const side = itemAt(sides, index);
    const nextSide = itemAt(sides, (index + 1) % sides.length);
    if (side >= 0) {
      halves.inside.push(place);
    }
    if (side <= 0) {
      halves.outside.push(place);
    }
    if (side * nextSide < 0) {
      const crossing = meet(place, nextOf(piece, index), side / (side - nextSide));
      halves.inside.push(crossing);
      halves.outside.push(crossing);
    }
  }
  return halves;
}

export function sideOf({ x, z }: Spot, { start, end }: Segment): number {
  return (end.x - start.x) * (z - start.z) - (end.z - start.z) * (x - start.x);
}

export function mayTouch(outline: Spot[], hole: Spot[]): boolean {
  const first = boundsOf(outline);
  const second = boundsOf(hole);
  const isBeside = first.left >= second.right || second.left >= first.right;
  return !isBeside && first.top < second.bottom && second.top < first.bottom;
}

function isEar(corners: Spot[], index: number): boolean {
  const triangle = cornerAt(corners, index);
  return signedArea(triangle) > TOO_SMALL && !corners.some((spot) => isInTheWay(spot, triangle));
}

function isInTheWay(spot: Spot, triangle: Spot[]): boolean {
  return (
    !triangle.some((corner) => distance(corner, spot) < TOO_SMALL) &&
    edgesOf(triangle).every((edge) => sideOf(spot, edge) > -TOO_SMALL)
  );
}

function cornerAt(corners: Spot[], index: number): Spot[] {
  return [itemAt(corners, index - 1), itemAt(corners, index), nextOf(corners, index)];
}

function nextOf<Place>(corners: Place[], index: number): Place {
  return itemAt(corners, (index + 1) % corners.length);
}

function cross(first: Spot, second: Spot): number {
  return first.x * second.z - first.z * second.x;
}
