import type { ArrangedPiece } from "../../arrangement.ts";
import type { FloorToArrange, Place } from "./arrange.ts";
import { isHanging } from "./hanging.ts";
import { snappingCabinet } from "./snap-cabinet.ts";
import { snapToWall } from "./snap-to-wall.ts";

export type LineUp = (wanted: Place, isAltHeld: boolean) => Place;

export function liningUp(floor: FloorToArrange, piece: ArrangedPiece): LineUp {
  const toWall = (wanted: Place): Place => snapToWall(floor, piece, wanted);
  if (piece.kind !== "cabinet") {
    return (wanted, isAltHeld) => (isAltHeld ? toWall(wanted) : wanted);
  }
  const snap = snappingCabinet(floor, piece);
  const freely = isHanging(piece) ? toWall : (wanted: Place): Place => wanted;
  return (wanted, isAltHeld) => (isAltHeld ? freely(wanted) : snap(wanted));
}
