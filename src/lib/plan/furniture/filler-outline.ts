import { facing, footprint } from "../box.ts";
import type { Box } from "../box.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import { alongAt, endsOfSize, reachFrom } from "./cabinet-ends.ts";
import { depthOfNeighbors, isCorner } from "./cabinets.ts";
import type { CabinetType } from "./cabinets.ts";
import type { Filler, ShownCabinet, ShownPiece, Size } from "./catalog.ts";

type Sized = { type: CabinetType; size: Pick<Size, "width" | "depth"> };
export type RowEnd = { back: Spot; outward: Spot; forward: Spot; rowAngle: number; deep: number };

const THINNEST = 0.001;
const UNMOVED = { at: { x: 0, z: 0 }, angle: 0 };

export function rowEndOf({ type, size }: Sized, side: Filler["side"], { at, angle } = UNMOVED): RowEnd {
  const end = endsOfSize(size, isCorner(type))[side];
  const rowAngle = angle + end.turn;
  const way = side === "right" ? 1 : -1;
  return {
    back: reachFrom(at, angle, end),
    outward: away({ x: 0, z: 0 }, alongAt(rowAngle), way),
    forward: facing(rowAngle),
    rowAngle,
    deep: isCorner(type) ? depthOfNeighbors(type) : size.depth,
  };
}

export function fillerOutline(cabinet: Sized, filler: Filler, pastFront = 0): Spot[] {
  const { back, outward, forward, deep } = rowEndOf(cabinet, filler.side);
  const spotAt = (out: number, reach: number): Spot => away(away(back, forward, out), outward, reach);
  const front = deep + pastFront;
  const wide = filler.atBack + ((filler.atFront - filler.atBack) * front) / deep;
  const [innerBack, outerBack] = [back, spotAt(0, Math.max(filler.atBack, THINNEST))];
  const [innerFront, outerFront] = [spotAt(front, 0), spotAt(front, Math.max(wide, THINNEST))];
  return filler.side === "right"
    ? [innerBack, outerBack, outerFront, innerFront]
    : [outerBack, innerBack, innerFront, outerFront];
}

export function withItsFillers(piece: ShownPiece): Box[] {
  const fillers = piece.type === "cabinet" ? (piece.fillers ?? []).map((filler) => fillerBox(piece, filler)) : [];
  return [footprint(piece), ...fillers];
}

export function fillerBox(piece: ShownCabinet, { side, atBack, atFront }: Filler): Box {
  const { back, outward, forward, rowAngle, deep } = rowEndOf({ type: piece.cabinet, size: piece }, side, piece);
  const width = (atBack + atFront) / 2;
  return { at: away(away(back, outward, width / 2), forward, deep / 2), along: alongAt(rowAngle), width, depth: deep };
}
