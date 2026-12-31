import type { ArrangedPiece } from "../../arrangement.ts";
import { asShown, othersOn } from "./arrange.ts";
import type { FloorToArrange, Place } from "./arrange.ts";
import type { ShownPiece } from "./catalog.ts";
import { putDown } from "./put-down.ts";
import { walledSidesOf } from "./shower-sides.ts";

export function showingAt(floor: FloorToArrange, piece: ArrangedPiece): (place: Place) => ShownPiece {
  const others = othersOn(floor);
  const { shift } = floor;
  const looks = new Map<string, ShownPiece>();
  return (place) => {
    const next = besideWalls(asShown(putDown(piece, place, { shift, others }), floor), floor);
    const key = JSON.stringify({ ...next, at: null, angle: null });
    const look = looks.get(key) ?? next;
    looks.set(key, look);
    return look;
  };
}

function besideWalls(piece: ShownPiece, { footing }: FloorToArrange): ShownPiece {
  if (piece.type !== "fitted-shower") {
    return piece;
  }
  return { ...piece, walledSides: walledSidesOf(piece, footing.wallParts).map(({ side }) => ({ side, gap: 0 })) };
}
