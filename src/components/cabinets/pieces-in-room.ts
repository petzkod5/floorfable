import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { Level } from "../../lib/house/level.ts";
import { roomAt } from "../../lib/house/room-at.ts";
import { placeOf } from "../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../lib/plan/furniture/arrange.ts";

export function piecesInRoomOf(
  piece: ArrangedPiece,
  { level, floor }: { level: Level; floor: FloorToArrange },
): ArrangedPiece[] {
  const roomOf = (one: ArrangedPiece): number | null => roomAt(level, placeOf(one, floor).at, null);
  const room = roomOf(piece);
  return floor.onShow.pieces.filter((one) => roomOf(one) === room);
}
