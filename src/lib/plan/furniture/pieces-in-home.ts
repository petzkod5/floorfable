import type { ArrangedPiece, Arrangement } from "../../arrangement.ts";
import type { ShownPiece } from "./catalog.ts";
import { pose } from "./poses.ts";

export function piecesInHome({ pieces }: Arrangement): ShownPiece[] {
  return pieces.map((piece) => toShownPiece(piece));
}

export function toShownPiece(piece: ArrangedPiece): ShownPiece {
  const { at, angle } = piece;
  if (piece.kind === "simple") {
    return pose(piece.type, at, angle);
  }
  const { productId, title } = piece;
  return { type: "product", productId, title, at, angle, ...piece.size, ...(piece.look && { look: piece.look }) };
}
