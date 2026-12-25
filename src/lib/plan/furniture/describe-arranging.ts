import { MAX_PIECES } from "../../arrangement.ts";
import type { ArrangedPiece } from "../../arrangement.ts";
import { pieceOn } from "./arrange.ts";
import type { FloorToArrange, FurnitureEdit, Refusal } from "./arrange.ts";
import type { FurnitureType } from "./catalog.ts";

const REASONS: Record<Exclude<Refusal["because"], "piece">, string> = {
  wall: "That overlaps a wall",
  stairs: "That overlaps the stairs",
  "stair-opening": "That covers the opening for the stairs",
  "no-floor": "There's no floor there",
  "too-many": `A floor can hold ${MAX_PIECES} pieces of furniture`,
};
const DONE = { move: "moved", turn: "turned", remove: "removed" };

export function nameOf(piece: ArrangedPiece): string {
  return piece.kind === "simple" ? nameOfType(piece.type) : piece.title;
}

export function nameOfType(type: FurnitureType): string {
  return type.replaceAll("-", " ");
}

export function describeEdit(edit: FurnitureEdit, floor: FloorToArrange): string {
  if (edit.kind === "put-back") {
    return "put all furniture back";
  }
  if (edit.kind === "add") {
    return `added ${oneOf(nameOf(edit.piece))}`;
  }
  const piece = pieceOn(floor, edit.id);
  return `${DONE[edit.kind]} ${piece ? `the ${nameOf(piece)}` : "furniture"}`;
}

export function describeRefusal(refusal: Refusal, moved: ArrangedPiece | null): string {
  if (refusal.because !== "piece") {
    return REASONS[refusal.because];
  }
  const name = nameOf(refusal.piece);
  const isAlike = moved !== null && nameOf(moved) === name;
  return `That overlaps ${isAlike ? "another" : "the"} ${name}`;
}

function oneOf(name: string): string {
  if (name === nameOfType("drawers")) {
    return name;
  }
  return `${/^[aeiou]/iu.test(name) ? "an" : "a"} ${name}`;
}
