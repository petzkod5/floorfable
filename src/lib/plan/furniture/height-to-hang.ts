import type { AppliancePiece, ArrangedPiece } from "../../arrangement.ts";
import { distanceToBox } from "../box.ts";
import type { Box } from "../box.ts";
import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import { fitsUnderCabinets, usualBottomOf } from "./appliances.ts";
import { toTenths } from "./cabinets.ts";
import { isWallCabinet } from "./hanging.ts";

export type Other = { piece: ArrangedPiece; box: Box; bottom: number };

const BETWEEN_CABINETS = 0.04;
const SAME_LENGTH = 1e-6;

export function hungAt(piece: ArrangedPiece, at: Spot, others: Other[]): ArrangedPiece {
  if (piece.kind !== "appliance" || !fitsUnderCabinets(piece.type)) {
    return piece;
  }
  const before = others.find((other) => other.piece.id === piece.id);
  if (before && distance(before.box.at, at) < SAME_LENGTH) {
    return piece;
  }
  const flush = bottomUnderCabinet(piece, at, others);
  if (flush !== null) {
    return { ...piece, bottom: flush };
  }
  return before && wasFlush(before, others) ? { ...piece, bottom: usualBottomOf(piece.type) } : piece;
}

function wasFlush({ piece, box, bottom }: Other, others: Other[]): boolean {
  const flush = piece.kind === "appliance" ? bottomUnderCabinet(piece, box.at, others) : null;
  return flush !== null && Math.abs(flush - bottom) < SAME_LENGTH;
}

function bottomUnderCabinet({ id, size }: AppliancePiece, middle: Spot, others: Other[]): number | null {
  const above = others.filter(
    ({ piece, box }) => piece.id !== id && isWallCabinet(piece) && distanceToBox(middle, box) < BETWEEN_CABINETS,
  );
  const bottom = toTenths(Math.min(...above.map((cabinet) => cabinet.bottom)) - size.height);
  return above.length > 0 && bottom >= 0 ? bottom : null;
}
