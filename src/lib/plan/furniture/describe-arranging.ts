import { MAX_PIECES } from "../../arrangement.ts";
import type { ArrangedPiece } from "../../arrangement.ts";
import { facing } from "../box.ts";
import type { Spot } from "../geometry.ts";
import { formatStep, formatWidth } from "../units.ts";
import type { Units } from "../units.ts";
import { WALL_HEIGHT } from "../walls.ts";
import { wayOf } from "../ways.ts";
import { APPLIANCES } from "./appliances.ts";
import { pieceOn } from "./arrange.ts";
import type { FloorToArrange, FurnitureEdit, Refusal } from "./arrange.ts";
import { builtInsOf } from "./built-ins.ts";
import { CABINETS } from "./cabinets.ts";
import type { FurnitureType, Size } from "./catalog.ts";
import type { LookEdit } from "./change-look.ts";
import { toShownPiece } from "./pieces-in-home.ts";
import { withBenchThatFits } from "./shower-benches.ts";
import { isDoubleVanity } from "./vanities.ts";

const REASONS: Record<Exclude<Refusal["because"], "piece">, string> = {
  wall: "That overlaps a wall",
  stairs: "That overlaps the stairs",
  "stair-opening": "That covers the opening for the stairs",
  "no-floor": "There's no floor there",
  ceiling: "That doesn't fit under the ceiling",
  "no-wall": "That needs a wall behind it",
  "too-many": `A floor can hold ${MAX_PIECES} pieces of furniture`,
};
const NO_MOVE = 0.005;
const DONE = { move: "moved", turn: "turned", remove: "removed" };

export function nameOf(piece: ArrangedPiece, units: Units): string {
  if (piece.kind === "cabinet") {
    const kind = isDoubleVanity(piece) ? "double vanity" : CABINETS[piece.type].name;
    const name = `${formatWidth(piece.size.width, units)} ${kind}`;
    return builtInsOf(piece).cooktop ? `${name} with a cooktop` : name;
  }
  if (piece.kind === "appliance") {
    return `${formatWidth(piece.size.width, units)} ${APPLIANCES[piece.type].name}`;
  }
  if (piece.kind === "fitted-shower") {
    const name = `${formatWidth(piece.size.width, units)} glass shower`;
    return withBenchThatFits(piece).bench ? `${name} with a bench` : name;
  }
  return piece.kind === "simple" ? nameOfType(piece.type) : piece.title;
}

export function nameOfType(type: FurnitureType): string {
  return type.replaceAll("-", " ");
}

export function describeEdit(edit: FurnitureEdit, floor: FloorToArrange, units: Units): string {
  if (edit.kind === "put-back") {
    return "reset the furniture on this floor";
  }
  if (edit.kind === "add") {
    return `added ${oneOf(nameOf(edit.piece, units))}`;
  }
  if ("look" in edit) {
    return describeNewLook(edit, floor, units);
  }
  const name = nameOn(floor, edit.id, units);
  return edit.kind === "swap"
    ? `swapped ${name} for ${oneOf(nameOf(edit.piece, units))}`
    : `${DONE[edit.kind]} ${name}`;
}

export function countStyled(pieces: ArrangedPiece[]): string {
  const dishwashers = pieces.filter(({ kind }) => kind === "appliance").length;
  const counts: [number, string][] = [
    [pieces.length - dishwashers, "cabinet"],
    [dishwashers, "dishwasher"],
  ];
  return counts
    .filter(([count]) => count > 0)
    .map(([count, name]) => `${count} ${name}${count === 1 ? "" : "s"}`)
    .join(" and ");
}

function describeNewLook({ kind, ids }: LookEdit, floor: FloorToArrange, units: Units): string {
  if (ids.length === 1) {
    return `changed ${nameOn(floor, ids[0], units)}`;
  }
  if (kind === "restyle-shower") {
    return `changed the look of ${ids.length} glass showers`;
  }
  const styled = ids.flatMap((id) => pieceOn(floor, id) ?? []);
  return `changed the ${kind === "restyle" ? `style of ${countStyled(styled)}` : `look of ${ids.length} appliances`}`;
}

function nameOn(floor: FloorToArrange, id: string | undefined, units: Units): string {
  const piece = pieceOn(floor, id);
  return piece ? `the ${nameOf(piece, units)}` : "furniture";
}

export function describeMove(piece: ArrangedPiece, by: Spot, units: Units): string {
  const parts = [
    { reach: Math.abs(by.x), way: by.x > 0 ? "right" : "left" },
    { reach: Math.abs(by.z), way: by.z > 0 ? "down" : "up" },
  ];
  const words = parts
    .filter(({ reach }) => reach >= NO_MOVE)
    .map(({ reach, way }) => `${formatStep(reach, units)} ${way}`);
  return `Moved the ${nameOf(piece, units)} ${words.join(" and ")}`;
}

export function describeTurn(piece: ArrangedPiece, angle: number, units: Units): string {
  const name = nameOf(piece, units);
  return `The ${name} ${isPlural(name) ? "face" : "faces"} ${wayOf(facing(angle))}`;
}

export function describeRefusal(refusal: Refusal, moved: ArrangedPiece | null, units: Units): string {
  if (refusal.because !== "piece") {
    return REASONS[refusal.because];
  }
  const name = nameOf(refusal.piece, units);
  const isAlike = moved !== null && nameOf(moved, units) === name;
  return `That overlaps ${isAlike ? "another" : "the"} ${name}`;
}

export function describeTooTall({ height }: Pick<Size, "height">, units: Units): string | null {
  return height > WALL_HEIGHT
    ? `It's taller than a room (${formatWidth(WALL_HEIGHT, units)}), so it only fits where there's no ceiling above it.`
    : null;
}

export function describeLack(piece: ArrangedPiece, room: string | undefined, units: Units): string {
  const place = room === undefined ? "here" : `in ${room}`;
  const lack = `There's no free place for ${oneOf(nameOf(piece, units))} ${place}.`;
  return [lack, describeTooTall(toShownPiece(piece), units)].filter(Boolean).join(" ");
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
  return `${/^(?:[aeiou]|8|1[18]\b)/iu.test(name) ? "an" : "a"} ${name}`;
}
