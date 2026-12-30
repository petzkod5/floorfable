import { z } from "zod";

import { appliancePieceSchema, cabinetStyleSchema, hingeSchema, MAX_PIECES } from "../arrangement.ts";
import type { ArrangedPiece } from "../arrangement.ts";
import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import { arrange, pieceOn, placeOf } from "../plan/furniture/arrange.ts";
import type { FurnitureEdit, Refusal } from "../plan/furniture/arrange.ts";
import { takesCabinetStyle } from "../plan/furniture/change-look.ts";
import { describeEdit, describeRefusal, nameOf } from "../plan/furniture/describe-arranging.ts";
import type { Units } from "../plan/units.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, InTheWay, Refused } from "./action.ts";
import { choosePlace, whereInput } from "./beside.ts";
import { findFloor, findPiece } from "./find.ts";
import type { LevelToChange } from "./find.ts";
import { angleInput, floorInput, itemInput, pieceIdInput, toPiece, toRadians } from "./inputs.ts";

const IN_THE_WAY: Record<Exclude<Refusal["because"], "piece">, string | null> = {
  wall: "a wall",
  stairs: "the stairs",
  "stair-opening": "the opening for the stairs",
  ceiling: "the ceiling",
  "no-floor": null,
  "no-wall": null,
  "too-many": null,
};

type Where = { storey: number; units: Units };

const { door, color, handle, countertop } = cabinetStyleSchema.shape;
const styleChangeInput = z.strictObject({
  door: door.exactOptional(),
  color: color.exactOptional(),
  handle: handle.exactOptional(),
  countertop: countertop.exactOptional(),
});

const restyleInput = z
  .strictObject({
    floor: floorInput,
    ids: z
      .array(pieceIdInput)
      .min(1)
      .max(MAX_PIECES)
      .describe("The cabinets to change. Dishwashers among them only take the countertop."),
    hinge: hingeSchema.optional().describe("The side a single door is hinged on, seen from the front."),
    style: styleChangeInput
      .optional()
      .describe(
        "What to change about the style. Whatever you leave out stays. A countertop is replaced as a whole, with its edge, and null takes it away.",
      ),
  })
  .refine(({ hinge, style }) => hinge !== undefined || style !== undefined, "Say what to change.");

const { finish, top, countertop: overDishwasher } = appliancePieceSchema.shape;
const refinishInput = z
  .strictObject({
    floor: floorInput,
    ids: z.array(pieceIdInput).min(1).max(MAX_PIECES).describe("The appliances to change."),
    finish: finish.optional(),
    top: top.unwrap().optional().describe("What the ranges among them cook on. Others ignore it."),
    hinge: hingeSchema
      .optional()
      .describe("The hinge side of the top-freezer and bottom-freezer fridges among them. Others ignore it."),
    countertop: overDishwasher
      .unwrap()
      .optional()
      .describe(
        "The countertop over the dishwashers among them, replaced as a whole with its edge. Null takes it away. Others ignore it.",
      ),
  })
  .refine(
    ({ countertop: over, ...wanted }) => over !== undefined || (wanted.finish ?? wanted.top ?? wanted.hinge),
    "Say what to change.",
  );

const pieceInput = z.strictObject({ floor: floorInput, id: pieceIdInput });

export const FURNITURE_ACTIONS = {
  "add-furniture": defineHomeChange(
    {
      description:
        "Puts a new piece of furniture on a floor. It's refused if it would overlap a wall, the stairs or other furniture, if it would go through the ceiling, or if a wall cabinet, microwave or hood has no wall behind it. find-free-places gives places where a piece fits. Say where with at, or with beside to go on with a row of cabinets and appliances.",
      input: z.strictObject({
        floor: floorInput,
        item: itemInput,
        ...whereInput,
        id: z.string().min(1).max(64).optional().describe("An id for the new piece. Leave it out to get one."),
      }),
    },
    (home, { floor: storey, item, id = crypto.randomUUID(), ...where }, units) =>
      onFloor(home, { storey, units }, (on) => {
        if (pieceOn(on.floor, id)) {
          return refuse(`There's already furniture with the id ${id} on ${on.level.name}.`);
        }
        const piece = toPiece(item, id);
        const place = choosePlace(on, piece, where);
        return place.refusal ? place : { kind: "add", piece, ...place };
      }),
  ),
  "move-furniture": defineHomeChange(
    {
      description:
        "Moves a piece of furniture to another place on its floor, and turns it if you give an angle. With beside, it goes on with a row of cabinets. It's refused if it doesn't fit there.",
      input: pieceInput.extend(whereInput),
    },
    (home, { floor: storey, id, ...where }, units) =>
      onPiece(home, { storey, id, units }, (piece, on) => {
        const place = choosePlace(on, piece, where);
        return place.refusal ? place : { kind: "move", id, ...place };
      }),
  ),
  "turn-furniture": defineHomeChange(
    {
      description: "Turns a piece of furniture where it stands. It's refused if it doesn't fit that way.",
      input: pieceInput.extend({ angle: angleInput }),
    },
    (home, { floor: storey, id, angle }, units) =>
      onPiece(home, { storey, id, units }, () => ({ kind: "turn", id, angle: toRadians(angle) })),
  ),
  "swap-furniture": defineHomeChange(
    {
      description:
        "Replaces a piece of furniture with another one. The new one gets the id of the old one and keeps its back where it was.",
      input: pieceInput.extend({ item: itemInput }),
    },
    (home, { floor: storey, id, item }, units) =>
      onPiece(home, { storey, id, units }, () => ({ kind: "swap", id, piece: toPiece(item, id) })),
  ),
  "restyle-cabinets": defineHomeChange(
    {
      description:
        "Changes the doors, color, handles and countertop, or the hinge side, of one or more kitchen cabinets on a floor. For the countertop of a whole room, name its dishwashers too. To change a size, use swap-furniture.",
      input: restyleInput,
    },
    (home, { floor: storey, ids, hinge, style }, units) =>
      onFloor(home, { storey, units }, ({ floor, level }) => {
        const stranger = ids.find((id) => !takesCabinetStyle(pieceOn(floor, id)));
        return stranger === undefined
          ? { kind: "restyle", ids, look: { hinge, style } }
          : refuse(`There's no cabinet with the id ${stranger} on ${level.name}.`);
      }),
  ),
  "restyle-appliances": defineHomeChange(
    {
      description:
        "Changes the finish, the top of ranges, the hinge side of fridges or the countertop over dishwashers, for one or more appliances on a floor. The simple fridge and stove have no finishes. To change a type or size, use swap-furniture.",
      input: refinishInput,
    },
    (home, { floor: storey, ids, ...look }, units) =>
      onFloor(home, { storey, units }, ({ floor, level }) => {
        const stranger = ids.find((id) => pieceOn(floor, id)?.kind !== "appliance");
        return stranger === undefined
          ? { kind: "refinish", ids, look }
          : refuse(`There's no appliance with the id ${stranger} on ${level.name}.`);
      }),
  ),
  "remove-furniture": defineHomeChange(
    { description: "Takes a piece of furniture out of the home.", input: pieceInput, isDestructive: true },
    (home, { floor: storey, id }, units) => onPiece(home, { storey, id, units }, () => ({ kind: "remove", id })),
  ),
  "put-back-furniture": defineHomeChange(
    {
      description:
        "Brings back the automatic layout of all furniture on one floor. What people added, moved or removed there is lost.",
      input: z.strictObject({ floor: floorInput }),
      isDestructive: true,
    },
    (home, { floor: storey }, units) => onFloor(home, { storey, units }, () => ({ kind: "put-back" })),
  ),
};

function onPiece(
  home: Home,
  { id, ...where }: Where & { id: string },
  editFor: (piece: ArrangedPiece, on: LevelToChange) => FurnitureEdit | Refused,
): HomeOutcome {
  return onFloor(home, where, (on) => {
    const found = findPiece(on, id);
    return found.refusal ? found : editFor({ ...found.piece, ...placeOf(found.piece, on.floor) }, on);
  });
}

function onFloor(
  home: Home,
  { storey, units }: Where,
  editFor: (on: LevelToChange) => FurnitureEdit | Refused,
): HomeOutcome {
  const found = findFloor(home, storey);
  if (found.refusal) {
    return found;
  }
  const edit = editFor(found);
  return "refusal" in edit ? edit : arrangeFloor(home, found, edit, units);
}

function arrangeFloor(home: Home, { level, floor }: LevelToChange, edit: FurnitureEdit, units: Units): HomeOutcome {
  const arranged = arrange(floor, edit);
  if (arranged.refusal) {
    const { refusal } = arranged;
    return refuse(describeRefusal(refusal, pieceIn(edit, floor.onShow.pieces), units), inTheWayOf(refusal, units));
  }
  const { arrangement } = arranged;
  const floors = home.floors.map((one) =>
    one.storey === level.storey && one.arrangement !== arrangement ? { ...one, arrangement } : one,
  );
  return {
    refusal: null,
    home: arrangement === floor.saved ? home : withContent(home, { ...home, floors }),
    change: { words: describeEdit(edit, floor, units), storey: level.storey, ids: idsIn(edit) },
  };
}

function pieceIn(edit: FurnitureEdit, pieces: ArrangedPiece[]): ArrangedPiece | null {
  if (edit.kind === "put-back" || "look" in edit) {
    return null;
  }
  return "piece" in edit ? edit.piece : (pieces.find(({ id }) => id === edit.id) ?? null);
}

function idsIn(edit: FurnitureEdit): string[] {
  if (edit.kind === "put-back") {
    return [];
  }
  if ("look" in edit) {
    return edit.ids;
  }
  return [edit.kind === "add" ? edit.piece.id : edit.id];
}

function inTheWayOf(refusal: Refusal, units: Units): InTheWay | null {
  if (refusal.because === "piece") {
    return { id: refusal.piece.id, name: nameOf(refusal.piece, units) };
  }
  const name = IN_THE_WAY[refusal.because];
  return name === null ? null : { id: null, name };
}
