import type { ArrangedPiece } from "../../arrangement.ts";
import { footprint, isNear } from "../box.ts";
import { distance } from "../geometry.ts";
import type { Countertop } from "./cabinets.ts";
import { FIRST_STYLE } from "./cabinets.ts";
import { canHaveCountertop, goesUnderCountertop } from "./countertops.ts";
import { toShownPiece } from "./pieces-in-home.ts";

type Source = { countertop: Countertop | null; isBeside: boolean; away: number };

const BESIDE = 0.02;

export function withCountertopNearby(piece: ArrangedPiece, others: ArrangedPiece[]): ArrangedPiece {
  if (piece.kind !== "appliance" || !goesUnderCountertop(piece.type) || piece.countertop !== undefined) {
    return piece;
  }
  const box = footprint(toShownPiece(piece));
  const sources = others.flatMap((other): Source[] => {
    const countertop = countertopChosenFor(other);
    const isBeside = isNear(box, footprint(toShownPiece(other)), BESIDE);
    return countertop === undefined ? [] : [{ countertop, isBeside, away: distance(piece.at, other.at) }];
  });
  const [nearest] = sources.toSorted(
    (one, other) => Number(other.isBeside) - Number(one.isBeside) || one.away - other.away,
  );
  return { ...piece, countertop: nearest ? nearest.countertop : FIRST_STYLE.countertop };
}

function countertopChosenFor(piece: ArrangedPiece): Countertop | null | undefined {
  if (piece.kind === "cabinet") {
    return canHaveCountertop(piece.type) ? piece.style.countertop : undefined;
  }
  return piece.kind === "appliance" ? piece.countertop : undefined;
}
