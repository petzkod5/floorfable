import { z } from "zod";

import type { ArrangedPiece } from "../arrangement.ts";
import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import { arrange, placeOf } from "../plan/furniture/arrange.ts";
import type { FurnitureEdit, Refusal } from "../plan/furniture/arrange.ts";
import { describeEdit, describeRefusal, nameOf } from "../plan/furniture/describe-arranging.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, InTheWay, Refused } from "./action.ts";
import { findFloor, findPiece } from "./find.ts";
import type { LevelToChange } from "./find.ts";
import { angleInput, floorInput, itemInput, pieceIdInput, spotInput, toPiece, toRadians } from "./inputs.ts";

const IN_THE_WAY: Record<Exclude<Refusal["because"], "piece">, string | null> = {
  wall: "a wall",
  stairs: "the stairs",
  "stair-opening": "the opening for the stairs",
  "no-floor": null,
  "too-many": null,
};

const pieceInput = z.strictObject({ floor: floorInput, id: pieceIdInput });

export const FURNITURE_ACTIONS = {
  "add-furniture": defineHomeChange(
    {
      description:
        "Puts a new piece of furniture on a floor. It's refused if it would overlap a wall, the stairs or other furniture. find-free-places gives places where a piece fits.",
      input: z.strictObject({
        floor: floorInput,
        item: itemInput,
        at: spotInput,
        angle: angleInput.default(0),
        id: z.string().min(1).max(64).optional().describe("An id for the new piece. Leave it out to get one."),
      }),
    },
    (home, { floor: storey, item, at, angle, id = crypto.randomUUID() }) =>
      onFloor(home, storey, ({ floor, level }) =>
        floor.onShow.pieces.some((piece) => piece.id === id)
          ? refuse(`There's already furniture with the id ${id} on ${level.name}.`)
          : { kind: "add", piece: toPiece(item, id), at, angle: toRadians(angle) },
      ),
  ),
  "move-furniture": defineHomeChange(
    {
      description:
        "Moves a piece of furniture to another place on its floor, and turns it if you give an angle. It's refused if it doesn't fit there.",
      input: pieceInput.extend({ at: spotInput, angle: angleInput.optional() }),
    },
    (home, { floor: storey, id, at, angle }) =>
      onPiece(home, { storey, id }, (piece) => ({
        kind: "move",
        id,
        at,
        angle: angle === undefined ? piece.angle : toRadians(angle),
      })),
  ),
  "turn-furniture": defineHomeChange(
    {
      description: "Turns a piece of furniture where it stands. It's refused if it doesn't fit that way.",
      input: pieceInput.extend({ angle: angleInput }),
    },
    (home, { floor: storey, id, angle }) =>
      onPiece(home, { storey, id }, () => ({ kind: "turn", id, angle: toRadians(angle) })),
  ),
  "swap-furniture": defineHomeChange(
    {
      description:
        "Replaces a piece of furniture with another one. The new one gets the id of the old one and keeps its back where it was.",
      input: pieceInput.extend({ item: itemInput }),
    },
    (home, { floor: storey, id, item }) =>
      onPiece(home, { storey, id }, () => ({ kind: "swap", id, piece: toPiece(item, id) })),
  ),
  "remove-furniture": defineHomeChange(
    { description: "Takes a piece of furniture out of the home.", input: pieceInput, isDestructive: true },
    (home, { floor: storey, id }) => onPiece(home, { storey, id }, () => ({ kind: "remove", id })),
  ),
  "put-back-furniture": defineHomeChange(
    {
      description:
        "Brings back the automatic layout of all furniture on one floor. What people added, moved or removed there is lost.",
      input: z.strictObject({ floor: floorInput }),
      isDestructive: true,
    },
    (home, { floor: storey }) => onFloor(home, storey, () => ({ kind: "put-back" })),
  ),
};

function onPiece(
  home: Home,
  { storey, id }: { storey: number; id: string },
  editFor: (piece: ArrangedPiece) => FurnitureEdit,
): HomeOutcome {
  return onFloor(home, storey, (on) => {
    const found = findPiece(on, id);
    return found.refusal ? found : editFor({ ...found.piece, ...placeOf(found.piece, on.floor) });
  });
}

function onFloor(home: Home, storey: number, editFor: (on: LevelToChange) => FurnitureEdit | Refused): HomeOutcome {
  const found = findFloor(home, storey);
  if (found.refusal) {
    return found;
  }
  const edit = editFor(found);
  return "refusal" in edit ? edit : arrangeFloor(home, found, edit);
}

function arrangeFloor(home: Home, { level, floor }: LevelToChange, edit: FurnitureEdit): HomeOutcome {
  const arranged = arrange(floor, edit);
  if (arranged.refusal) {
    return refuse(describeRefusal(arranged.refusal, pieceIn(edit, floor.onShow.pieces)), inTheWayOf(arranged.refusal));
  }
  const { arrangement } = arranged;
  const floors = home.floors.map((one) =>
    one.storey === level.storey && one.arrangement !== arrangement ? { ...one, arrangement } : one,
  );
  return {
    refusal: null,
    home: arrangement === floor.saved ? home : withContent(home, { ...home, floors }),
    change: { words: describeEdit(edit, floor), storey: level.storey, ids: idsIn(edit) },
  };
}

function pieceIn(edit: FurnitureEdit, pieces: ArrangedPiece[]): ArrangedPiece | null {
  if (edit.kind === "put-back") {
    return null;
  }
  return "piece" in edit ? edit.piece : (pieces.find(({ id }) => id === edit.id) ?? null);
}

function idsIn(edit: FurnitureEdit): string[] {
  if (edit.kind === "put-back") {
    return [];
  }
  return [edit.kind === "add" ? edit.piece.id : edit.id];
}

function inTheWayOf(refusal: Refusal): InTheWay | null {
  if (refusal.because === "piece") {
    return { id: refusal.piece.id, name: nameOf(refusal.piece) };
  }
  const name = IN_THE_WAY[refusal.because];
  return name === null ? null : { id: null, name };
}
