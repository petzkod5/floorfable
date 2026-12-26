import { MAX_PIECES } from "../../arrangement.ts";
import type { ArrangedPiece } from "../../arrangement.ts";
import { facing } from "../box.ts";
import type { Spot } from "../geometry.ts";
import { formatStep } from "../units.ts";
import type { Units } from "../units.ts";
import { wayOf } from "../ways.ts";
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
const NO_MOVE = 0.005;
const DONE = { move: "moved", turn: "turned", remove: "removed" };

export function nameOf(piece: ArrangedPiece): string {
  return piece.kind === "simple" ? nameOfType(piece.type) : piece.title;
}

export function nameOfType(type: FurnitureType): string {
  return type.replaceAll("-", " ");
}

export function describeEdit(edit: FurnitureEdit, floor: FloorToArrange): string {
  if (edit.kind === "put-back") {
    return "reset the furniture on this floor";
  }
  if (edit.kind === "add") {
    return `added ${oneOf(nameOf(edit.piece))}`;
  }
  const piece = pieceOn(floor, edit.id);
  const name = piece ? `the ${nameOf(piece)}` : "furniture";
  return edit.kind === "swap" ? `swapped ${name} for ${oneOf(nameOf(edit.piece))}` : `${DONE[edit.kind]} ${name}`;
}

export function describeMove(piece: ArrangedPiece, by: Spot, units: Units): string {
  const parts = [
    { reach: Math.abs(by.x), way: by.x > 0 ? "right" : "left" },
    { reach: Math.abs(by.z), way: by.z > 0 ? "down" : "up" },
  ];
  const words = parts
    .filter(({ reach }) => reach >= NO_MOVE)
    .map(({ reach, way }) => `${formatStep(reach, units)} ${way}`);
  return `Moved the ${nameOf(piece)} ${words.join(" and ")}`;
}

export function describeTurn(piece: ArrangedPiece, angle: number): string {
  const name = nameOf(piece);
  return `The ${name} ${isPlural(name) ? "face" : "faces"} ${wayOf(facing(angle))}`;
}

export function describeRefusal(refusal: Refusal, moved: ArrangedPiece | null): string {
  if (refusal.because !== "piece") {
    return REASONS[refusal.because];
  }
  const name = nameOf(refusal.piece);
  const isAlike = moved !== null && nameOf(moved) === name;
  return `That overlaps ${isAlike ? "another" : "the"} ${name}`;
}

export function asSentence(words: string): string {
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function isPlural(name: string): boolean {
  return name === nameOfType("drawers");
}

export function oneOf(name: string): string {
  if (isPlural(name)) {
    return name;
  }
  return `${/^[aeiou]/iu.test(name) ? "an" : "a"} ${name}`;
}
