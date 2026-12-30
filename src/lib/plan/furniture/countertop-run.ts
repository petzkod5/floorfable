import type { ArrangedPiece } from "../../arrangement.ts";
import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import type { Wall } from "../model.ts";
import { asShown } from "./arrange.ts";
import type { FloorToArrange } from "./arrange.ts";
import { endsOfSize, reachFrom } from "./cabinet-ends.ts";
import { isCorner } from "./cabinets.ts";
import type { ShownPiece } from "./catalog.ts";
import { hasCountertop, isSameTop } from "./countertop-rows.ts";
import { withFillers } from "./fillers.ts";
import { isSameWay } from "./snap-to-wall.ts";

export type RowSide = "left" | "right";
type RowEnd = { at: Spot; angle: number };

const FARTHEST_NEIGHBOR = 0.08;
const OPPOSITE = { left: "right", right: "left" } as const;

export function endOfRow(piece: ShownPiece, side: RowSide): RowEnd {
  const isInCorner = piece.type === "cabinet" && isCorner(piece.cabinet);
  const end = endsOfSize(piece, isInCorner)[side];
  return { at: reachFrom(piece.at, piece.angle, end), angle: piece.angle + end.turn };
}

export function interruptsCountertop(piece: ShownPiece): boolean {
  return piece.type === "stove" || piece.type === "sink" || (piece.type === "appliance" && piece.top !== undefined);
}

export function nextAlongCountertop(piece: ShownPiece, side: RowSide, pieces: ShownPiece[]): ShownPiece | null {
  const end = endOfRow(piece, side);
  const near = pieces.flatMap((other) => {
    if (other === piece || !(hasCountertop(other) || interruptsCountertop(other))) {
      return [];
    }
    const next = endOfRow(other, OPPOSITE[side]);
    const gap = distance(end.at, next.at);
    return isSameWay(end.angle, next.angle) && gap < FARTHEST_NEIGHBOR ? [{ other, gap }] : [];
  });
  return near.toSorted((one, other) => one.gap - other.gap)[0]?.other ?? null;
}

export function countertopRun(piece: ArrangedPiece, floor: FloorToArrange, walls: Wall[]): string[] {
  const { pieces } = floor.onShow;
  const shown = withFillers(
    pieces.map((one) => asShown(one, floor)),
    walls,
  );
  const first = shown[pieces.findIndex(({ id }) => id === piece.id)];
  const run = new Set(first ? [first] : []);
  for (const member of run) {
    for (const next of besideOnRun(member, shown)) {
      run.add(next);
    }
  }
  return pieces
    .filter((_, index) => shown.some((one, at) => at === index && run.has(one) && hasCountertop(one)))
    .map(({ id }) => id);
}

function besideOnRun(piece: ShownPiece, pieces: ShownPiece[]): ShownPiece[] {
  const ends = [nextAlongCountertop(piece, "left", pieces), nextAlongCountertop(piece, "right", pieces)];
  const flush = hasCountertop(piece) ? pieces.filter((other) => hasCountertop(other) && isSameTop(piece, other)) : [];
  return [...ends.filter((next) => next !== null), ...flush];
}
