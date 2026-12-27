import { splitAlong } from "../house/cut.ts";
import { itemAt } from "../item-at.ts";
import { distance, edgesOf, polygonArea } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { isIndoors } from "./between-rooms.ts";
import { shiftBy } from "./free-place.ts";
import { crossesItself } from "./outlines.ts";
import type { DrawnRoom } from "./sketch.ts";
import {
  acrossLine,
  alongLine,
  areParallel,
  besideLine,
  crossingOf,
  lengthOf,
  partOfLine,
  shadowOn,
  without,
} from "./spans.ts";
import { shiftSpot, snapSpan } from "./wall-run.ts";
import type { Shift } from "./wall-run.ts";
import { NEAR } from "./wall-stretches.ts";
import type { NextRoom } from "./walls-around.ts";

type Piece = Segment & { was: number[]; isMoved: boolean };

const BESIDE = 0.3;
const TOUCHING = 0.02;
const STRAIGHT = 0.01;

export function moveOutline(room: DrawnRoom, from: number, shift: Shift): NextRoom {
  const pieces = edgesOf(room.corners).flatMap((edge, index) => cutEdge(edge, index, shift));
  if (pieces.every(({ isMoved }) => !isMoved)) {
    return { from, room };
  }
  if (!isIndoors(room) && isWithin(room, shift)) {
    return { from, room: { ...room, corners: shiftBy(room.corners, shift.by) } };
  }
  const outline = joinStraight(connect(pieces).filter((piece) => lengthOf(piece) > TOUCHING));
  const corners = outline.map(({ start }) => start);
  return !isIndoors(room) && crossesItself(corners)
    ? { from, room: { ...room, corners: cutBeside(room.corners, shift.from) } }
    : { from, room: { ...room, corners }, was: outline.map(({ was }) => was) };
}

function cutBeside(corners: Spot[], run: Segment): Spot[] {
  const across = acrossLine(run);
  const halves = [run.start, run.end].map((end, index) => {
    const { inside, outside } = splitAlong(corners, end, away(end, across, 1));
    return index === 0 ? inside : outside;
  });
  return halves.toSorted((first, second) => polygonArea(second) - polygonArea(first)).at(0) ?? corners;
}

function cutEdge(edge: Segment, index: number, shift: Shift): Piece[] {
  const length = lengthOf(edge);
  const [shadow] = shadowOn(edge, shift.from, BESIDE);
  if (!shadow || shadow.to - shadow.from < Math.min(NEAR, length / 2)) {
    return [{ ...edge, was: [index], isMoved: false }];
  }
  const span = snapSpan(edge, shadow);
  const { start, end } = partOfLine(edge, span);
  const moved = { start: shiftSpot(start, shift), end: shiftSpot(end, shift), was: [index], isMoved: true };
  const rest = without([{ from: 0, to: length }], [span]).map((one) => ({
    ...partOfLine(edge, one),
    was: [index],
    isMoved: false,
  }));
  return [...rest, moved].toSorted((first, second) => orderOf(first, edge, moved) - orderOf(second, edge, moved));
}

function orderOf(piece: Piece, edge: Segment, moved: Piece): number {
  if (piece === moved) {
    return 0;
  }
  return distance(piece.start, edge.start) < STRAIGHT ? -1 : 1;
}

function connect(pieces: Piece[]): Piece[] {
  const ends = pieces.map((piece, index) => meet(piece, itemAt(pieces, (index + 1) % pieces.length)));
  return pieces.flatMap((piece, index) => {
    const before = itemAt(ends, index - 1);
    const after = itemAt(ends, index);
    const connector = { start: after.end, end: after.start, was: [], isMoved: true };
    return [{ ...piece, start: before.start, end: after.end }, connector];
  });
}

function meet(piece: Piece, next: Piece): Segment {
  if (piece.isMoved === next.isMoved || areParallel(piece, next)) {
    return { start: next.start, end: piece.end };
  }
  const corner = piece.isMoved ? slideTo(piece.end, next, piece) : slideTo(next.start, piece, next);
  return { start: corner, end: corner };
}

function slideTo(moved: Spot, still: Piece, along: Piece): Spot {
  return Math.abs(besideLine(still, moved)) < BESIDE ? crossingOf(along, still) : moved;
}

function joinStraight(pieces: Piece[]): Piece[] {
  const start = pieces.findIndex((piece, index) => !isStraight(itemAt(pieces, index - 1), piece));
  const turned = [...pieces.slice(start), ...pieces.slice(0, start)];
  const joined: Piece[] = [];
  for (const piece of turned) {
    const last = joined.at(-1);
    if (last && isStraight(last, piece)) {
      joined[joined.length - 1] = { ...last, end: piece.end, was: [...last.was, ...piece.was] };
    } else {
      joined.push(piece);
    }
  }
  return joined;
}

function isStraight(piece: Piece, next: Piece): boolean {
  const isSeam = piece.isMoved || next.isMoved;
  return (
    isSeam &&
    Math.abs(besideLine(piece, next.end)) < STRAIGHT &&
    alongLine(piece, next.end) > lengthOf(piece) - STRAIGHT
  );
}

function isWithin({ corners }: DrawnRoom, { from }: Shift): boolean {
  return edgesOf(corners).some((edge) =>
    shadowOn(edge, from, BESIDE).some((span) => {
      const { from: start, to } = snapSpan(edge, span);
      return start === 0 && to === lengthOf(edge);
    }),
  );
}
