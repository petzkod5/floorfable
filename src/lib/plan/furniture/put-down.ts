import type { ArrangedPiece } from "../../arrangement.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import { withCountertopNearby } from "./countertop-nearby.ts";
import { hungAt } from "./height-to-hang.ts";
import type { Other } from "./height-to-hang.ts";

type Target = { at?: Spot; angle: number };
type On = { shift: Spot; others: Other[] };

export function putDown(piece: ArrangedPiece, { at, angle }: Target, { shift, others }: On): ArrangedPiece {
  const hung = at ? hungAt(piece, at, others) : piece;
  const savedAt = at ? away(at, shift, -1) : piece.at;
  return withCountertopNearby(
    { ...hung, at: savedAt, angle, placedBy: "person" },
    others.map((other) => other.piece),
  );
}
