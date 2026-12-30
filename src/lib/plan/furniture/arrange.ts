import { MAX_PIECES } from "../../arrangement.ts";
import type { ArrangedPiece, Arrangement } from "../../arrangement.ts";
import { itemAt } from "../../item-at.ts";
import { facing, footprint, overlaps } from "../box.ts";
import type { Box } from "../box.ts";
import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import { isCorner } from "./cabinets.ts";
import { blocksTheWay, isRug } from "./catalog.ts";
import type { ShownPiece } from "./catalog.ts";
import { withLook } from "./change-look.ts";
import type { LookEdit } from "./change-look.ts";
import { badFootingOf, heightsTakenBy, isInDoorway, isLevelWith, isThroughCeiling, spaceTakenBy } from "./footing.ts";
import type { BadFooting, Footing } from "./footing.ts";
import { badHangingOf, isHanging } from "./hanging.ts";
import type { BadHanging } from "./hanging.ts";
import { toShownPiece } from "./pieces-in-home.ts";
import { putDown } from "./put-down.ts";

export type Place = { at: Spot; angle: number };
export type FurnitureEdit =
  | ({ kind: "add"; piece: ArrangedPiece } & Place)
  | ({ kind: "move"; id: string } & Place)
  | { kind: "turn"; id: string; angle: number }
  | { kind: "swap"; id: string; piece: ArrangedPiece }
  | { kind: "remove"; id: string }
  | LookEdit
  | { kind: "put-back" };
type BadHeight = BadHanging | "ceiling";
type Change = Exclude<FurnitureEdit, { kind: "add" | "put-back" } | LookEdit>;
export type Refusal = { because: BadFooting | BadHeight | "too-many" } | { because: "piece"; piece: ArrangedPiece };
type Arranged = { refusal: null; arrangement: Arrangement | null } | { refusal: Refusal };
export type FloorToArrange = { footing: Footing; shift: Spot; saved: Arrangement | null; onShow: Arrangement };
type Other = { piece: ArrangedPiece; box: Box; bottom: number; top: number; isRug: boolean };

const SAME_PLACE = 1e-6;

export function arrange(floor: FloorToArrange, edit: FurnitureEdit): Arranged {
  if (edit.kind === "put-back") {
    return { refusal: null, arrangement: null };
  }
  if (edit.kind === "add") {
    return add(floor, edit.piece, edit);
  }
  if ("look" in edit) {
    return changeLooks(floor, edit);
  }
  const piece = pieceOn(floor, edit.id);
  return piece ? change(floor, piece, edit) : { refusal: null, arrangement: floor.saved };
}

export function floorAfter(floor: FloorToArrange, edit: FurnitureEdit): FloorToArrange {
  const arranged = arrange(floor, edit);
  const saved = arranged.refusal === null ? arranged.arrangement : null;
  return saved ? { ...floor, saved, onShow: saved } : floor;
}

export function arrangeAll(floor: FloorToArrange, edits: FurnitureEdit[]): Arranged {
  const [edit, ...later] = edits;
  if (!edit) {
    return { refusal: null, arrangement: floor.saved };
  }
  return later.length === 0 ? arrange(floor, edit) : arrangeAll(floorAfter(floor, edit), later);
}

function change(floor: FloorToArrange, piece: ArrangedPiece, edit: Change): Arranged {
  const { saved, onShow } = floor;
  if (edit.kind === "remove") {
    return keep(onShow.pieces.filter((one) => one !== piece));
  }
  if (edit.kind === "swap") {
    return swap(floor, piece, edit.piece);
  }
  const others = othersOn(floor);
  const next = putDown(piece, edit, { shift: floor.shift, others });
  if (isSamePlace(piece, next)) {
    return { refusal: null, arrangement: saved };
  }
  const refusal = findRefusal(next, others, floor);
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
  const { shift } = floor;
  return (place) => findRefusal(putDown(piece, place, { shift, others }), others, floor);
}

export function misplacedOn(floor: FloorToArrange): Set<string> {
  const others = othersOn(floor);
  const misplaced = floor.onShow.pieces.filter(
    (piece) => findRefusal(piece, others, floor) !== null || isBeforeDoor(piece, floor),
  );
  return new Set(misplaced.map(({ id }) => id));
}

function isBeforeDoor(piece: ArrangedPiece, floor: FloorToArrange): boolean {
  const shown = asShown(piece, floor);
  return blocksTheWay(shown) && isInDoorway(spaceTakenBy(shown), floor.footing);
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
  const on = { shift: floor.shift, others: othersOn(floor) };
  return refusal ? { refusal } : keep([...floor.onShow.pieces, putDown(piece, place, on)]);
}

function swap(floor: FloorToArrange, old: ArrangedPiece, wanted: ArrangedPiece): Arranged {
  const next = { ...wanted, id: old.id };
  const refusalIn = checkerFor(floor, next);
  const tries = placesInstead(floor, old, next).map((place) => ({ place, refusal: refusalIn(place) }));
  const { place, refusal } = tries.find((one) => one.refusal === null) ?? itemAt(tries, 0);
  const on = { shift: floor.shift, others: othersOn(floor) };
  return refusal ? { refusal } : keep(floor.onShow.pieces.map((one) => (one === old ? putDown(next, place, on) : one)));
}

function changeLooks({ saved, onShow }: FloorToArrange, edit: LookEdit): Arranged {
  const chosen = new Set(edit.ids);
  const pieces = onShow.pieces.map((piece) => (chosen.has(piece.id) ? withLook(piece, edit) : piece));
  const isChanged = pieces.some((piece, index) => piece !== onShow.pieces[index]);
  return isChanged ? keep(pieces) : { refusal: null, arrangement: saved };
}

function placesInstead(floor: FloorToArrange, old: ArrangedPiece, next: ArrangedPiece): Place[] {
  const middle = placeOf(old, floor);
  const [before, after] = [asShown(old, floor), asShown(next, floor)];
  const backKept = { ...middle, at: away(middle.at, facing(old.angle), (after.depth - before.depth) / 2) };
  if (next.kind !== "cabinet" || !isCorner(next.type)) {
    return [backKept, middle];
  }
  const { along } = footprint(before);
  return [{ ...backKept, at: away(backKept.at, along, (after.width - before.width) / 2) }, backKept, middle];
}

export function othersOn(floor: FloorToArrange): Other[] {
  return floor.onShow.pieces.map((piece) => {
    const shown = asShown(piece, floor);
    const { bottom, height } = shown;
    return { piece, box: footprint(shown), bottom, top: bottom + height, isRug: isRug(shown) };
  });
}

function findRefusal(piece: ArrangedPiece, others: Other[], floor: FloorToArrange): Refusal | null {
  const shown = asShown(piece, floor);
  const space = spaceTakenBy(shown);
  const rivals = others.filter((other) => other.piece.id !== piece.id && other.isRug === isRug(shown));
  const heights = heightsTakenBy(shown);
  const inTheWay = rivals.find((other) => isLevelWith(heights, other) && overlaps(space, other.box));
  if (inTheWay) {
    return { because: "piece", piece: inTheWay.piece };
  }
  const because = badFootingOf(space, floor.footing) ?? badHeightOf(piece, shown, floor);
  return because && { because };
}

function badHeightOf(piece: ArrangedPiece, shown: ShownPiece, { footing }: FloorToArrange): BadHeight | null {
  if (isThroughCeiling(shown, footing)) {
    return "ceiling";
  }
  return isHanging(piece) ? badHangingOf(shown, footing.wallParts) : null;
}

export function isSamePlace(first: Place, second: Place): boolean {
  return distance(first.at, second.at) < SAME_PLACE && distance(facing(first.angle), facing(second.angle)) < SAME_PLACE;
}

function keep(pieces: ArrangedPiece[]): Arranged {
  return pieces.length > MAX_PIECES
    ? { refusal: { because: "too-many" } }
    : { refusal: null, arrangement: { version: 1, pieces } };
}
