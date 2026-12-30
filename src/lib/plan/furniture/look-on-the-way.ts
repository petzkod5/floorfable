import type { ArrangedPiece } from "../../arrangement.ts";
import { asShown, putAt } from "./arrange.ts";
import type { FloorToArrange, Place } from "./arrange.ts";
import type { ShownPiece } from "./catalog.ts";
import { countertopOf } from "./countertops.ts";

export function lookOnTheWay(floor: FloorToArrange, piece: ArrangedPiece): (place: Place) => ShownPiece {
  const looks = new Map<string, ShownPiece>();
  return (place) => {
    const next = asShown(putAt(floor, piece, place), floor);
    const key = JSON.stringify(countertopOf(next));
    const look = looks.get(key) ?? next;
    looks.set(key, look);
    return look;
  };
}
