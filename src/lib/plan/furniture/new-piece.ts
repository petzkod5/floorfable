import type { ArrangedPiece } from "../../arrangement.ts";
import type { FurnitureType } from "./catalog.ts";

export function newPiece(type: FurnitureType): ArrangedPiece {
  return { id: crypto.randomUUID(), kind: "simple", type, at: { x: 0, z: 0 }, angle: 0, placedBy: "person" };
}

export function copyOf(piece: ArrangedPiece): ArrangedPiece {
  return { ...piece, id: crypto.randomUUID(), placedBy: "person" };
}
