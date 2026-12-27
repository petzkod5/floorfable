import { signedArea } from "../house/cut.ts";
import { itemAt } from "../item-at.ts";
import { distance, edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { tidyOutline } from "./outlines.ts";
import { alongLine, besideLine, gapToLine, lengthOf, spotAlong } from "./spans.ts";

type Joined = { outline: Spot[]; fault: null } | { outline: null; fault: "apart" | "around" };

const ACROSS_WALL = 0.35;
const SAME_CORNER = 0.15;
const TOUCHING = 0.005;
const SHORTEST_SHARED = 0.5;
const STRAIGHT = 0.01;

export function joinOutlines(one: Spot[], other: Spot[]): Joined {
  const second = settle(inOneWay(other), inOneWay(one));
  const first = settle(inOneWay(one), second);
  const corners = [...first, ...second];
  const [ours, theirs] = [first, second].map((outline) => cutAt(corners, outline));
  const pieces = [...(ours ?? []), ...(theirs ?? [])];
  const isShared = (piece: Segment): boolean => pieces.some((back) => isReverse(piece, back));
  const shared = pieces.filter((piece) => isShared(piece));
  if (shared.reduce((sum, piece) => sum + lengthOf(piece), 0) / 2 < SHORTEST_SHARED) {
    return { outline: null, fault: "apart" };
  }
  const left = pieces.filter((piece) => !isShared(piece));
  const outline = walkAround(left);
  return outline.length === left.length
    ? { outline: withoutSeams(outline, shared), fault: null }
    : { outline: null, fault: "around" };
}

function inOneWay(corners: Spot[]): Spot[] {
  return signedArea(corners) < 0 ? corners.toReversed() : corners;
}

function settle(corners: Spot[], others: Spot[]): Spot[] {
  return tidyOutline(corners.map((corner) => settleOne(corner, others)));
}

function settleOne(corner: Spot, others: Spot[]): Spot {
  const [nearest] = edgesOf(others)
    .filter((edge) => lengthOf(edge) > TOUCHING)
    .map((edge) => ({ edge, gap: gapToLine(edge, corner) }))
    .toSorted((first, second) => first.gap - second.gap);
  if (!nearest || nearest.gap > ACROSS_WALL) {
    return corner;
  }
  const { edge } = nearest;
  const spot = spotAlong(edge, Math.min(Math.max(alongLine(edge, corner), 0), lengthOf(edge)));
  return others.find((other) => distance(other, spot) < SAME_CORNER) ?? spot;
}

function cutAt(corners: Spot[], outline: Spot[]): Segment[] {
  return edgesOf(outline).flatMap((edge) => {
    const length = lengthOf(edge);
    const between = corners
      .map((spot) => ({ spot, along: alongLine(edge, spot), beside: Math.abs(besideLine(edge, spot)) }))
      .filter(({ along, beside }) => beside < TOUCHING && along > TOUCHING && along < length - TOUCHING)
      .toSorted((first, second) => first.along - second.along)
      .map(({ spot }) => spot);
    const stops = tidyOutline([edge.start, ...between, edge.end]);
    return stops.slice(1).map((end, index) => ({ start: itemAt(stops, index), end }));
  });
}

function isReverse(piece: Segment, back: Segment): boolean {
  return distance(piece.start, back.end) < TOUCHING && distance(piece.end, back.start) < TOUCHING;
}

function walkAround(pieces: Segment[]): Spot[] {
  const left = pieces.slice(1);
  const outline = pieces.slice(0, 1).map(({ start }) => start);
  let end = pieces[0]?.end;
  while (end && left.length > 0) {
    const from = end;
    const index = left.findIndex(({ start }) => distance(start, from) < TOUCHING);
    const [next] = index === -1 ? [] : left.splice(index, 1);
    end = next?.end;
    outline.push(...(next ? [next.start] : []));
  }
  return outline;
}

function withoutSeams(outline: Spot[], shared: Segment[]): Spot[] {
  return outline.filter((corner, index) => {
    const isSeam = shared.some(
      ({ start, end }) => distance(start, corner) < TOUCHING || distance(end, corner) < TOUCHING,
    );
    const around = { start: itemAt(outline, index - 1), end: itemAt(outline, (index + 1) % outline.length) };
    return !isSeam || Math.abs(besideLine(around, corner)) > STRAIGHT;
  });
}
