import type { Size } from "./catalog.ts";

export type SeatEnd = "arm" | "back" | "open";
export type SeatFront = "nothing" | "chaise" | "return" | "ottoman";
type Ends<Kind> = { left: Kind; right: Kind };
export type SeatLayout = {
  rowDepth: number;
  ends: Ends<SeatEnd>;
  fronts: Ends<SeatFront>;
  returnEnd: SeatEnd;
  hasMiddle: boolean;
  seats?: number;
};

const DEEPEST_ROW = 1.3;
const USUAL_ROW = 1;
const DEEPEST_CHAISE = 1.9;
const WIDEST_CORNER_PIECE = 1.3;

export function seatLayoutFor(title: string, { width, depth }: Size): SeatLayout {
  const name = title.toLowerCase();
  if (depth <= DEEPEST_ROW) {
    const isCornerPiece = width <= WIDEST_CORNER_PIECE && /\bcorner\b/u.test(name);
    const ends = isCornerPiece ? ({ left: "back", right: "open" } as const) : endsOf(name);
    const seats = seatsIn(name);
    return {
      rowDepth: depth,
      ends,
      fronts: onSide("nothing", name),
      returnEnd: "open",
      hasMiddle: false,
      ...(seats !== null && { seats }),
    };
  }
  const fronts = frontsOf(name, depth);
  return {
    rowDepth: Math.min(USUAL_ROW, depth * 0.62),
    ends: besideReturns(endsOf(name), fronts),
    fronts,
    returnEnd: /\bbumper\b|\bopen\b|\bone arm\b|\barmless\b/u.test(name) ? "open" : "arm",
    hasMiddle: /\bpit\b/u.test(name),
  };
}

function seatsIn(name: string): number | null {
  const found = /\b(?<count>[1-5])-(?:seat|piece)\b.*\bsofa\b/u.exec(name)?.groups?.["count"];
  return found === undefined ? null : Number(found);
}

function endsOf(name: string): Ends<SeatEnd> {
  if (/\barmless\b|\bopen\b|\bmiddle\b/u.test(name)) {
    return { left: "open", right: "open" };
  }
  if (/\bone arm\b|\bleft (?:arm|end|side)\b/u.test(name)) {
    return { left: "arm", right: "open" };
  }
  return /\bright (?:arm|end|side)\b/u.test(name) ? { left: "open", right: "arm" } : { left: "arm", right: "arm" };
}

function frontsOf(name: string, depth: number): Ends<SeatFront> {
  if (/\bpit\b|\bu\b/u.test(name)) {
    return { left: "return", right: "return" };
  }
  if (/\bdouble\b/u.test(name)) {
    return { left: "chaise", right: "chaise" };
  }
  const hasChaise = /\bchaise\b|\blounger\b/u.test(name);
  if (/\bcorner\b|\bl\b|\bbumper\b/u.test(name)) {
    return { left: hasChaise ? "chaise" : "nothing", right: "return" };
  }
  if (hasChaise) {
    return onSide("chaise", name);
  }
  if (/\bottoman\b/u.test(name)) {
    return onSide("ottoman", name);
  }
  return onSide(depth > DEEPEST_CHAISE ? "return" : "chaise", name);
}

function onSide(front: SeatFront, name: string): Ends<SeatFront> {
  return /\bleft\b/u.test(name) ? { left: front, right: "nothing" } : { left: "nothing", right: front };
}

function besideReturns(ends: Ends<SeatEnd>, fronts: Ends<SeatFront>): Ends<SeatEnd> {
  return {
    left: fronts.left === "return" ? "back" : ends.left,
    right: fronts.right === "return" ? "back" : ends.right,
  };
}
