import { itemAt } from "../../../../lib/item-at.ts";

export type Point = readonly [x: number, y: number];

export type Opening = {
  kind: "window" | "door" | "slider" | "gap";
  at: number;
  width: number;
  hinge: "start" | "end";
  side: 1 | -1;
};

export type Wall = {
  from: Point;
  to: Point;
  thickness: number;
  overrun: Point;
  openings: Opening[];
};

export type Piece = { shape: string; at: Point; turn: number };

export type Pattern = { corner: Point; size: Point; step: Point };

export type RoomName = { name: string; at: Point };

export type House = {
  size: Point;
  axes: { across: number[]; down: number[] };
  outer: Wall[];
  inner: Wall[];
  pieces: Piece[];
  patterns: Pattern[];
  rooms: RoomName[];
};

const OUTER = 0.9;
const INNER = 0.42;
const PARTY = 0.7;

export function outerWalls(corners: readonly Point[], openings: Record<number, Opening[]>): Wall[] {
  const corner = (index: number): Point => itemAt(corners, index % corners.length);
  return corners.map((from, index) => {
    const to = corner(index + 1);
    const overrun = [
      overrunAt(corner(index + corners.length - 1), from, to),
      overrunAt(from, to, corner(index + 2)),
    ] as const;
    return { from, to, thickness: OUTER, overrun, openings: openings[index] ?? [] };
  });
}

function overrunAt(before: Point, corner: Point, after: Point): number {
  const turn = directionOf(corner, after) - directionOf(before, corner);
  return Math.abs((OUTER / 2) * Math.tan(Math.atan2(Math.sin(turn), Math.cos(turn)) / 2));
}

export function directionOf(from: Point, to: Point): number {
  return Math.atan2(to[1] - from[1], to[0] - from[0]);
}

export function lengthOf({ from, to }: Wall): number {
  return Math.hypot(to[0] - from[0], to[1] - from[1]);
}

export function innerWall(from: Point, to: Point, ...openings: Opening[]): Wall {
  return { from, to, thickness: INNER, overrun: [INNER / 2, INNER / 2], openings };
}

export function partyWall(from: Point, to: Point, ...openings: Opening[]): Wall {
  return { from, to, thickness: PARTY, overrun: [PARTY / 2, PARTY / 2], openings };
}

export function windowAt(at: number, width: number): Opening {
  return { kind: "window", at, width, hinge: "start", side: 1 };
}

export function doorAt(at: number, hinge: Opening["hinge"], side: Opening["side"], width = 2.8): Opening {
  return { kind: "door", at, width, hinge, side };
}

export function sliderAt(at: number, width: number): Opening {
  return { kind: "slider", at, width, hinge: "start", side: 1 };
}

export function gapAt(at: number, width: number): Opening {
  return { kind: "gap", at, width, hinge: "start", side: 1 };
}

export function put(shape: string, x: number, y: number, turn = 0): Piece {
  return { shape, at: [x, y], turn };
}

export function name(text: string, x: number, y: number): RoomName {
  return { name: text, at: [x, y] };
}
