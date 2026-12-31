import { itemAt } from "../item-at.ts";
import { cornersOf, wallBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { boundsOf, inFrame } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import type { Heights } from "./faces.ts";
import { partOf } from "./ramps.ts";

export type DividerSide = "start" | "end" | "top" | "bottom" | "beside";
export type Divider = { box: Box; atStart: Heights; atEnd: Heights; hidden?: DividerSide[] };
export type Slope = (share: number) => Heights;
export type Storeys = { bottom: number; top: number; below: Wall[]; above: Wall[] };
type Span = { from: number; to: number };

const SHORTEST_PIECE = 0.005;
const LOWEST_PIECE = 0.1;
export const OVER_THE_JOINT = 0.02;
export const PROUD = 0.0003;

export function aroundWalls(box: Box, slope: Slope, { bottom, top, below, above }: Storeys): Divider[] {
  const under = spansIn(box, below);
  const over = spansIn(box, above);
  const lap = OVER_THE_JOINT / box.width;
  const starts = under.filter(({ from }) => from > 0 && from < 1).map(({ from }) => from + lap);
  const ends = under.filter(({ to }) => to > 0 && to < 1).map(({ to }) => to - lap);
  const cuts = [0, 1, ...starts, ...ends].toSorted((first, second) => first - second);
  const pieces = cuts.slice(1).flatMap((to, index) => {
    const from = itemAt(cuts, index);
    const middle = (from + to) / 2;
    const between = (share: number): Heights => {
      const heights = slope(share);
      const besideWall = under.length > 0 ? bottom : heights.bottom;
      return {
        bottom: isWithin(under, middle) ? top : besideWall,
        top: over.length > 0 ? top : heights.top,
      };
    };
    const { bottom: lowest, top: highest } = between(middle);
    const isSeen = (to - from) * box.width > SHORTEST_PIECE && highest - lowest > LOWEST_PIECE;
    const hidden: DividerSide[] = [
      ...(under.length > 0 ? (["bottom"] as const) : []),
      "top",
      ...(from > 0 ? (["start"] as const) : []),
      ...(to < 1 ? (["end"] as const) : []),
    ];
    const piece = standingProud(partOf(box, from, to));
    return isSeen ? [{ box: piece, hidden, atStart: between(from), atEnd: between(to) }] : [];
  });
  return over.length > 0 ? pieces : [...pieces, topOver(box, slope)];
}

function topOver(box: Box, slope: Slope): Divider {
  const hidden: DividerSide[] = ["start", "end", "bottom", "beside"];
  return { box: standingProud(box), atStart: slope(0), atEnd: slope(1), hidden };
}

export function lapOver(box: Box, { from, to }: Span): Box {
  const lap = OVER_THE_JOINT / box.width;
  return standingProud(partOf(box, from > 0 ? from - lap : from, to < 1 ? to + lap : to));
}

function standingProud(box: Box): Box {
  return { ...box, depth: box.depth + PROUD * 6 };
}

export function reachAlong(box: Box, wall: Wall): Span {
  const { left, right } = boundsOf(cornersOf(wallBox(wall)).map((corner) => inFrame(corner, box.at, box.along)));
  return { from: left / box.width + 0.5, to: right / box.width + 0.5 };
}

function spansIn(box: Box, walls: Wall[]): Span[] {
  return walls
    .filter((wall) => {
      const { top, bottom } = boundsOf(cornersOf(wallBox(wall)).map((corner) => inFrame(corner, box.at, box.along)));
      return top < 0 && bottom > 0 && bottom - top < box.depth * 2 && wall.openings.length === 0;
    })
    .map((wall) => reachAlong(box, wall));
}

function isWithin(spans: Span[], share: number): boolean {
  return spans.some(({ from, to }) => share > from && share < to);
}
