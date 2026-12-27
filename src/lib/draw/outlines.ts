import { cutOut, signedArea, triangulate } from "../house/cut.ts";
import { itemAt } from "../item-at.ts";
import { distance, edgesOf, polygonArea } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { gapToLine } from "./spans.ts";

export const MOST_CORNERS = 40;
const SAME_CORNER = 0.02;

export function tidyOutline(corners: Spot[]): Spot[] {
  return corners.filter((corner, index) => distance(corner, itemAt(corners, index - 1)) > SAME_CORNER);
}

export function crossesItself(corners: Spot[]): boolean {
  const edges = edgesOf(corners);
  return edges.some((edge, index) =>
    edges.some((other, place) => {
      const isNeighbour = Math.abs(index - place) <= 1 || Math.abs(index - place) === edges.length - 1;
      return !isNeighbour && doCross(edge, other);
    }),
  );
}

export function sharedArea(first: Spot[], second: Spot[]): number {
  const left = cutOut(first, triangulate(second));
  return polygonArea(first) - left.reduce((sum, piece) => sum + polygonArea(piece), 0);
}

function doCross(first: Segment, second: Segment): boolean {
  const isTouching = [first.start, first.end].some((end) => gapToLine(second, end) < SAME_CORNER);
  return isTouching || crosses(first, second);
}

export function crosses(first: Segment, second: Segment): boolean {
  return areApart(first, second) && areApart(second, first);
}

function areApart({ start, end }: Segment, other: Segment): boolean {
  return signedArea([start, end, other.start]) * signedArea([start, end, other.end]) < 0;
}
