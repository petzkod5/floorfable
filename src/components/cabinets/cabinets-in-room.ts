import type { ArrangedPiece, CabinetPiece } from "../../lib/arrangement.ts";
import type { Level } from "../../lib/house/level.ts";
import { roomAt } from "../../lib/house/room-at.ts";
import { placeOf } from "../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../lib/plan/furniture/arrange.ts";

export function cabinetsInRoomOf(cabinet: CabinetPiece, level: Level, floor: FloorToArrange): CabinetPiece[] {
  const roomOf = (piece: ArrangedPiece): number | null => roomAt(level, placeOf(piece, floor).at, null);
  const room = roomOf(cabinet);
  return floor.onShow.pieces.filter((piece) => piece.kind === "cabinet").filter((piece) => roomOf(piece) === room);
}
