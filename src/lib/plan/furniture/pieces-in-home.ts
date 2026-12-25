import type { ArrangedPiece, Arrangement } from "../../arrangement.ts";
import type { Plan } from "../model.ts";
import type { ShownPiece } from "./catalog.ts";
import { furnish } from "./furnish.ts";
import { pose } from "./poses.ts";

export function piecesInHome(plan: Plan, arrangement: Arrangement | null): ShownPiece[] {
  return arrangement ? arrangement.pieces.map((piece) => toShownPiece(piece)) : furnish(plan);
}

export function toShownPiece(piece: ArrangedPiece): ShownPiece {
  const { at, angle } = piece;
  return piece.kind === "simple" ? pose(piece.type, at, angle) : { type: "product", at, angle, ...piece.size };
}
