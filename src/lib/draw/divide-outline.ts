import { itemAt } from "../item-at.ts";
import { edgesOf, isInside, middleOf, spotBetween } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { alongLine, besideLine, lengthOf } from "./spans.ts";

type Halves = { first: Spot[]; second: Spot[] };

const ON_LINE = 0.001;
const SHORTEST_LINE = 0.1;

export function divideOutline(corners: Spot[], line: Segment): Halves | null {
  if (lengthOf(line) < SHORTEST_LINE) {
    return null;
  }
  const ring = edgesOf(corners).flatMap((edge) => [edge.start, ...crossingOf(edge, line)]);
  const met = ring
    .map((spot, index) => ({ spot, index, along: alongLine(line, spot) }))
    .filter(({ spot }) => Math.abs(besideLine(line, spot)) < ON_LINE)
    .toSorted((first, second) => first.along - second.along);
  const middle = lengthOf(line) / 2;
  const before = met.findLast(({ along }) => along <= middle);
  const after = met.find(({ along }) => along > middle);
  if (!before || !after || !isInside(middleOf({ start: before.spot, end: after.spot }), corners)) {
    return null;
  }
  return { first: partOfRing(ring, before.index, after.index), second: partOfRing(ring, after.index, before.index) };
}

function crossingOf({ start, end }: Segment, line: Segment): Spot[] {
  const [from, to] = [besideLine(line, start), besideLine(line, end)];
  const isCrossed = Math.min(from, to) < -ON_LINE && Math.max(from, to) > ON_LINE;
  return isCrossed ? [spotBetween(start, end, from / (from - to))] : [];
}

function partOfRing(ring: Spot[], from: number, to: number): Spot[] {
  const count = ((to - from + ring.length) % ring.length) + 1;
  return Array.from({ length: count }, (_, step) => itemAt(ring, (from + step) % ring.length));
}
