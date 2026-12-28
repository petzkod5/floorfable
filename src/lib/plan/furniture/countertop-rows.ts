import { footprint, isNear } from "../box.ts";
import type { ShownCabinet, ShownPiece } from "./catalog.ts";
import { countertopOn } from "./countertops.ts";

const TOUCHING = 0.002;

export function countertopRows(pieces: ShownPiece[]): Map<ShownPiece, number> {
  const left = new Set(pieces.filter((piece) => hasCountertop(piece)));
  const rows = new Map<ShownPiece, number>();
  for (const first of left) {
    const row = [first];
    left.delete(first);
    for (const piece of row) {
      rows.set(piece, pieces.indexOf(first));
      const next = [...left].filter((other) => isSameTop(piece, other));
      row.push(...next);
      for (const other of next) {
        left.delete(other);
      }
    }
  }
  return rows;
}

export function hasCountertop(piece: ShownPiece): piece is ShownCabinet {
  return piece.type === "cabinet" && countertopOn({ type: piece.cabinet, style: piece.style }) !== null;
}

export function isSameTop(first: ShownPiece, second: ShownPiece): boolean {
  const isLevel = Math.abs(first.bottom + first.height - second.bottom - second.height) < TOUCHING;
  return isLevel && isNear(footprint(first), footprint(second), TOUCHING);
}
