import { footprint, overlaps, wallBox } from "../box.ts";
import type { Box } from "../box.ts";
import { dot, firstWallOn } from "../first-wall.ts";
import { distance } from "../geometry.ts";
import type { Wall } from "../model.ts";
import { away } from "../path.ts";
import { inches } from "./cabinets.ts";
import { isRug } from "./catalog.ts";
import type { Filler, ShownCabinet, ShownPiece } from "./catalog.ts";
import { fillerBox, rowEndOf } from "./filler-outline.ts";
import type { RowEnd } from "./filler-outline.ts";
import { heightsTakenBy, isLevelWith } from "./footing.ts";
import { isSameWay } from "./snap-to-wall.ts";

type Side = Filler["side"];
type Widths = Omit<Filler, "side">;
type Neighbor = { cabinet: ShownCabinet; gap: number; deep: number };
type Room = { pieces: ShownPiece[]; walls: Box[] };

const TOO_NARROW = 0.001;
const TOO_WIDE = inches(3) - TOO_NARROW;
const BACKS_IN_LINE = 0.01;
const CLEAR_OF_BACK_WALL = 0.01;
const INSIDE = 0.02;
const TENTHS_OF_MILLIMETERS = 10_000;
const SIDES: Side[] = ["left", "right"];

export function withFillers(pieces: ShownPiece[], walls: Wall[]): ShownPiece[] {
  const room = { pieces, walls: walls.map((wall) => wallBox(wall)) };
  return pieces.map((piece) => {
    if (piece.type !== "cabinet") {
      return piece;
    }
    const fillers = SIDES.flatMap((side) => fillerBeside(piece, side, room) ?? []);
    return fillers.length > 0 ? { ...piece, fillers } : piece;
  });
}

function fillerBeside(cabinet: ShownCabinet, side: Side, { pieces, walls }: Room): Filler | null {
  const end = endOf(cabinet, side);
  const toWall = widthsToWall(end, walls);
  const neighbor = nextInRow(cabinet, side, pieces);
  const isNextInRow = neighbor !== null && (toWall === null || neighbor.gap < Math.max(toWall.atBack, toWall.atFront));
  if (isNextInRow && !fillsToward(neighbor, { cabinet, side, deep: end.deep })) {
    return null;
  }
  const widths = isNextInRow ? { atBack: neighbor.gap, atFront: neighbor.gap } : toWall;
  if (!widths || Math.max(widths.atBack, widths.atFront) < TOO_NARROW) {
    return null;
  }
  const filler = { side, atBack: toTenths(widths.atBack), atFront: toTenths(widths.atFront) };
  const others = pieces.filter((piece) => piece !== cabinet && piece !== neighbor?.cabinet);
  return isInTheWay(fillerBox(cabinet, filler), cabinet, others) ? null : filler;
}

function endOf(cabinet: ShownCabinet, side: Side): RowEnd {
  return rowEndOf({ type: cabinet.cabinet, size: cabinet }, side, cabinet);
}

function widthsToWall({ back, outward, forward, deep }: RowEnd, walls: Box[]): Widths | null {
  const [nearBack, nearFront] = [CLEAR_OF_BACK_WALL, deep - CLEAR_OF_BACK_WALL].map((out) => {
    const start = away(away(back, forward, out), outward, -INSIDE);
    const wall = firstWallOn({ start, end: away(start, outward, INSIDE + TOO_WIDE) }, walls);
    return wall ? distance(start, wall.point) - INSIDE : Infinity;
  });
  if (nearBack === undefined || nearFront === undefined || Math.max(nearBack, nearFront) >= TOO_WIDE) {
    return null;
  }
  const beyond = ((nearFront - nearBack) * CLEAR_OF_BACK_WALL) / (deep - CLEAR_OF_BACK_WALL * 2);
  return { atBack: Math.max(0, nearBack - beyond), atFront: Math.max(0, nearFront + beyond) };
}

function nextInRow(cabinet: ShownCabinet, side: Side, pieces: ShownPiece[]): Neighbor | null {
  const { back, outward, forward, rowAngle } = endOf(cabinet, side);
  const heights = heightsTakenBy(cabinet);
  const neighbors = pieces.flatMap((piece): Neighbor[] => {
    if (piece === cabinet || piece.type !== "cabinet" || !isLevelWith(heights, heightsTakenBy(piece))) {
      return [];
    }
    const end = endOf(piece, side === "left" ? "right" : "left");
    const off = { x: end.back.x - back.x, z: end.back.z - back.z };
    const gap = dot(off, outward);
    const isInRow = isSameWay(rowAngle, end.rowAngle) && Math.abs(dot(off, forward)) < BACKS_IN_LINE;
    return isInRow && gap >= TOO_NARROW && gap < TOO_WIDE ? [{ cabinet: piece, gap, deep: end.deep }] : [];
  });
  return neighbors.toSorted((one, other) => one.gap - other.gap)[0] ?? null;
}

function fillsToward(
  neighbor: Neighbor,
  { cabinet, side, deep }: { cabinet: ShownCabinet; side: Side; deep: number },
): boolean {
  const larger = cabinet.height - neighbor.cabinet.height || deep - neighbor.deep;
  return larger < 0 || (larger === 0 && side === "right");
}

function isInTheWay(gap: Box, cabinet: ShownCabinet, others: ShownPiece[]): boolean {
  const heights = heightsTakenBy(cabinet);
  const middle = { ...gap, width: gap.width / 2, depth: gap.depth - INSIDE * 2 };
  return others.some(
    (piece) => !isRug(piece) && isLevelWith(heights, heightsTakenBy(piece)) && overlaps(middle, footprint(piece)),
  );
}

function toTenths(meters: number): number {
  return Math.round(meters * TENTHS_OF_MILLIMETERS) / TENTHS_OF_MILLIMETERS;
}
