import { MAX_PIECES } from "../../arrangement.ts";
import type { ArrangedPiece, Arrangement } from "../../arrangement.ts";
import { facing, footprint, overlaps } from "../box.ts";
import type { Box } from "../box.ts";
import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import type { ShownPiece } from "./catalog.ts";
import { badFootingOf, spaceTakenBy } from "./footing.ts";
import type { BadFooting, Footing } from "./footing.ts";
import { toShownPiece } from "./pieces-in-home.ts";

export type Place = { at: Spot; angle: number };
export type FurnitureEdit =
  | ({ kind: "add"; piece: ArrangedPiece } & Place)
  | ({ kind: "move"; id: string } & Place)
  | { kind: "turn"; id: string; angle: number }
  | { kind: "remove"; id: string }
  | { kind: "put-back" };
export type Refusal = { because: BadFooting | "too-many" } | { because: "piece"; piece: ArrangedPiece };
export type Arranged = { refusal: null; arrangement: Arrangement | null } | { refusal: Refusal };
export type FloorToArrange = { footing: Footing; shift: Spot; saved: Arrangement | null; onShow: Arrangement };
type Other = { piece: ArrangedPiece; box: Box };

const SAME_PLACE = 1e-6;

export function arrange(floor: FloorToArrange, edit: FurnitureEdit): Arranged {
  if (edit.kind === "put-back") {
    return { refusal: null, arrangement: null };
  }
  if (edit.kind === "add") {
    return add(floor, edit.piece, edit);
  }
  const { saved, onShow } = floor;
  const piece = pieceOn(floor, edit.id);
  if (!piece) {
    return { refusal: null, arrangement: saved };
  }
  if (edit.kind === "remove") {
    return keep(onShow.pieces.filter((one) => one !== piece));
  }
  const next = placed(piece, edit, floor);
  if (isSamePlace(piece, next)) {
    return { refusal: null, arrangement: saved };
  }
  const refusal = findRefusal(next, othersOn(floor), floor);
  return refusal ? { refusal } : keep(onShow.pieces.map((one) => (one === piece ? next : one)));
}

export function refusalToAdd({ onShow }: FloorToArrange): Refusal | null {
  return onShow.pieces.length >= MAX_PIECES ? { because: "too-many" } : null;
}

export function refusalAt(floor: FloorToArrange, piece: ArrangedPiece, place: Place): Refusal | null {
  return checkerFor(floor, piece)(place);
}

export function checkerFor(floor: FloorToArrange, piece: ArrangedPiece): (place: Place) => Refusal | null {
  const others = othersOn(floor);
  return (place) => findRefusal(placed(piece, place, floor), others, floor);
}

export function misplacedOn(floor: FloorToArrange): Set<string> {
  const others = othersOn(floor);
  const misplaced = floor.onShow.pieces.filter((piece) => findRefusal(piece, others, floor) !== null);
  return new Set(misplaced.map(({ id }) => id));
}

export function pieceOn({ onShow }: FloorToArrange, id: string | undefined): ArrangedPiece | null {
  return onShow.pieces.find((piece) => piece.id === id) ?? null;
}

export function placeOf({ at, angle }: ArrangedPiece, { shift }: Pick<FloorToArrange, "shift">): Place {
  return { at: away(at, shift, 1), angle };
}

export function asShown(piece: ArrangedPiece, floor: Pick<FloorToArrange, "shift">): ShownPiece {
  return { ...toShownPiece(piece), ...placeOf(piece, floor) };
}

function add(floor: FloorToArrange, piece: ArrangedPiece, place: Place): Arranged {
  const refusal = refusalToAdd(floor) ?? refusalAt(floor, piece, place);
  return refusal ? { refusal } : keep([...floor.onShow.pieces, placed(piece, place, floor)]);
}

function othersOn(floor: FloorToArrange): Other[] {
  return floor.onShow.pieces.map((piece) => ({ piece, box: footprint(asShown(piece, floor)) }));
}

function findRefusal(piece: ArrangedPiece, others: Other[], floor: FloorToArrange): Refusal | null {
  const space = spaceTakenBy(asShown(piece, floor));
  const inTheWay = others.find((other) => other.piece.id !== piece.id && overlaps(space, other.box));
  if (inTheWay) {
    return { because: "piece", piece: inTheWay.piece };
  }
  const because = badFootingOf(space, floor.footing);
  return because && { because };
}

function placed(
  piece: ArrangedPiece,
  { at, angle }: { at?: Spot; angle: number },
  { shift }: FloorToArrange,
): ArrangedPiece {
  return { ...piece, at: at ? away(at, shift, -1) : piece.at, angle, placedBy: "person" };
}

export function isSamePlace(first: Place, second: Place): boolean {
  return distance(first.at, second.at) < SAME_PLACE && distance(facing(first.angle), facing(second.angle)) < SAME_PLACE;
}

function keep(pieces: ArrangedPiece[]): Arranged {
  return pieces.length > MAX_PIECES
    ? { refusal: { because: "too-many" } }
    : { refusal: null, arrangement: { version: 1, pieces } };
}
