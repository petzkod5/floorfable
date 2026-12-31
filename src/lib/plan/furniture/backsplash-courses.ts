import { facing } from "../box.ts";
import { dot } from "../first-wall.ts";
import { away } from "../path.ts";
import type { Strip } from "./backsplash-areas.ts";
import { REACH_OVER_COUNTERTOP } from "./backsplashes.ts";
import type { Backsplash } from "./backsplashes.ts";
import { alongAt } from "./cabinet-ends.ts";
import { isCorner } from "./cabinets.ts";
import type { ShownPiece } from "./catalog.ts";
import { hasCountertop } from "./countertop-rows.ts";
import type { Topped } from "./countertop-rows.ts";
import { endOfRow, interruptsCountertop, nextAlongCountertop } from "./countertop-run.ts";
import type { RowSide } from "./countertop-run.ts";
import { countertopOf } from "./countertops.ts";

export type Course = { look: Backsplash; strips: Strip[]; countertop: number };

export function courseOf(piece: ShownPiece, pieces: ShownPiece[]): Course | null {
  return hasCountertop(piece) ? courseOver(piece) : courseBehind(piece, pieces);
}

export function topOf({ look, countertop }: Course): number {
  return countertop + REACH_OVER_COUNTERTOP[look.height];
}

function courseOver(piece: Topped): Course | null {
  const look = countertopOf(piece)?.backsplash;
  return look ? { look, strips: stripsOver(piece), countertop: piece.bottom + piece.height } : null;
}

function stripsOver(piece: Topped): Strip[] {
  const { width, depth, angle } = piece;
  const fillers = piece.type === "cabinet" ? (piece.fillers ?? []) : [];
  const [left = 0, right = 0] = (["left", "right"] as const).map(
    (side) => fillers.find((filler) => filler.side === side)?.atBack,
  );
  if (piece.type === "cabinet" && isCorner(piece.cabinet)) {
    const back = away(away(piece.at, alongAt(angle), -width / 2), facing(angle), -depth / 2);
    const { at, angle: turned } = endOfRow(piece, "left");
    return [
      { start: back, angle, width: width + right },
      { start: away(at, alongAt(turned), -left), angle: turned, width: depth + left },
    ];
  }
  const start = away(endOfRow(piece, "left").at, alongAt(angle), -left);
  return [{ start, angle, width: left + width + right }];
}

function courseBehind(piece: ShownPiece, pieces: ShownPiece[]): Course | null {
  if (!interruptsCountertop(piece)) {
    return null;
  }
  const [left, right] = [coursePast(piece, "left", pieces), coursePast(piece, "right", pieces)];
  if (!left || !right) {
    return null;
  }
  const { angle } = piece;
  const start = endOfRow(piece, "left").at;
  const reachTo = (side: RowSide): number => {
    const next = nextAlongCountertop(piece, side, pieces);
    const end = next && endOfRow(next, side === "left" ? "right" : "left").at;
    return end ? dot({ x: end.x - start.x, z: end.z - start.z }, alongAt(angle)) : 0;
  };
  const from = reachTo("left");
  const next = nextAlongCountertop(piece, "right", pieces);
  const to = next && interruptsCountertop(next) ? piece.width : reachTo("right");
  const strip = { start: away(start, alongAt(angle), from), angle, width: to - from };
  return { look: left.look, strips: [strip], countertop: Math.min(left.countertop, right.countertop) };
}

function coursePast(piece: ShownPiece, side: RowSide, pieces: ShownPiece[]): Course | null {
  const next = nextAlongCountertop(piece, side, pieces);
  if (!next) {
    return null;
  }
  return hasCountertop(next) ? courseOver(next) : coursePast(next, side, pieces);
}
