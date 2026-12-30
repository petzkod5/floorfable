import { z } from "zod";

import type { ArrangedPiece } from "../arrangement.ts";
import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import { arrangeAll, floorAfter, pieceOn, placeOf } from "../plan/furniture/arrange.ts";
import type { FurnitureEdit, Refusal } from "../plan/furniture/arrange.ts";
import { finishOf, takesCabinetStyle, withLook } from "../plan/furniture/change-look.ts";
import type { LookEdit } from "../plan/furniture/change-look.ts";
import { describeEdit, describeRefusal, nameOf } from "../plan/furniture/describe-arranging.ts";
import type { Units } from "../plan/units.ts";
import { defineHomeChange, refuse } from "./action.ts";
import type { HomeOutcome, InTheWay, Refused } from "./action.ts";
import { choosePlace, whereInput } from "./beside.ts";
import { findFloor, findPiece } from "./find.ts";
import type { LevelToChange } from "./find.ts";
import { angleInput, floorInput, itemInput, pieceIdInput, toPiece, toRadians } from "./inputs.ts";
import { refinishInput, restyleInput, restyleShowerInput } from "./look-inputs.ts";
import { backsplashEdits } from "./restyle-backsplash.ts";
import type { BacksplashChange } from "./restyle-backsplash.ts";
import { whyNotRestyled } from "./shower-refusals.ts";

type RestyleEdit = Extract<LookEdit, { kind: "restyle" }>;

const IN_THE_WAY: Record<Exclude<Refusal["because"], "piece">, string | null> = {
  wall: "a wall",
  stairs: "the stairs",
  "stair-opening": "the opening for the stairs",
  ceiling: "the ceiling",
  "no-floor": null,
  "no-wall": null,
  "too-many": null,
};

type InSteps = { steps: FurnitureEdit[]; inAll: FurnitureEdit };
type Where = { storey: number; units: Units };

const pieceInput = z.strictObject({ floor: floorInput, id: pieceIdInput });

export const FURNITURE_ACTIONS = {
  "add-furniture": defineHomeChange(
    {
      description:
        "Puts a new piece of furniture on a floor. It's refused if it would overlap a wall, the stairs or other furniture, if it would go through the ceiling, or if a wall cabinet, medicine cabinet, microwave or hood has no wall behind it. find-free-places gives places where a piece fits. Say where with at, or with beside to go on with a row of cabinets and appliances.",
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
        "Changes the doors, color, handles, countertop and backsplash, the hinge side, the built-in ovens and cooktop, or the fronts, basins and taps of vanities, of one or more cabinets on a floor. A backsplash goes along the whole countertop by itself. Medicine cabinets only take the color and the hinge side. For the countertop of a whole room, name its dishwashers too. To change a size, use swap-furniture.",
      input: restyleInput,
    },
    (home, { floor: storey, ids, backsplash, ...look }, units) =>
      onFloor(home, { storey, units }, (on) => {
        const { floor, level } = on;
        const stranger = ids.find((id) => !takesCabinetStyle(pieceOn(floor, id)));
        if (stranger !== undefined) {
          return refuse(`There's no cabinet with the id ${stranger} on ${level.name}.`);
        }
        const edit: RestyleEdit = { kind: "restyle", ids, look };
        if (look.cooktop && !ids.some((id) => hasCooktop(pieceOn(floor, id), edit))) {
          return refuse("A cooktop needs a base cabinet that is 30 or 36 inches wide and has a countertop.");
        }
        return backsplash === undefined ? edit : withBacksplashEdits(edit, backsplash, on);
      }),
  ),
  "restyle-appliances": defineHomeChange(
    {
      description:
        "Changes the finish, the top of ranges, the hinge side of fridges or the countertop over dishwashers, for one or more appliances on a floor. For one finish in a whole room, name its cabinets with an oven or cooktop too. The simple fridge and stove have no finishes. To change a type or size, use swap-furniture.",
      input: refinishInput,
    },
    (home, { floor: storey, ids, ...look }, units) =>
      onFloor(home, { storey, units }, ({ floor, level }) => {
        const stranger = ids.find((id) => finishOf(pieceOn(floor, id)) === null);
        return stranger === undefined
          ? { kind: "refinish", ids, look }
          : refuse(`There's no appliance with the id ${stranger} on ${level.name}.`);
      }),
  ),
  "restyle-showers": defineHomeChange(
    {
      description:
        "Changes the entrance, its side, the frame, the color of the tiles or the bench of one or more glass showers or bathtubs with a shower head on a floor. The simple shower and bathtub have none of these, and a bathtub has no bench. To change a size, or a shower into a bathtub or back, use swap-furniture.",
      input: restyleShowerInput,
    },
    (home, { floor: storey, ids, ...look }, units) =>
      onFloor(home, { storey, units }, ({ floor, level }) => {
        const stranger = ids.find((id) => pieceOn(floor, id)?.kind !== "fitted-shower");
        if (stranger !== undefined) {
          return refuse(`There's no glass shower with the id ${stranger} on ${level.name}.`);
        }
        const refusal = ids.map((id) => whyNotRestyled(pieceOn(floor, id), look)).find((why) => why !== null);
        return refusal === undefined ? { kind: "restyle-shower", ids, look } : refuse(refusal);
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

function withBacksplashEdits(
  edit: RestyleEdit,
  backsplash: BacksplashChange,
  { level, floor }: LevelToChange,
): InSteps | Refused {
  const edits = backsplashEdits(edit.ids, backsplash, { level, floor: floorAfter(floor, edit) });
  const isAlone = Object.values(edit.look).every((wanted) => wanted === undefined);
  if (edits.length === 0 && isAlone) {
    return refuse("There's no backsplash there to change. A new one needs a pattern, and a countertop below it.");
  }
  const ids = new Set([...(isAlone ? [] : edit.ids), ...edits.flatMap((one) => one.ids)]);
  return { steps: [edit, ...edits], inAll: { ...edit, ids: [...ids] } };
}

function hasCooktop(piece: ArrangedPiece | null, edit: LookEdit): boolean {
  const next = piece && withLook(piece, edit);
  return next?.kind === "cabinet" && next.cooktop !== undefined;
}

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
  editFor: (on: LevelToChange) => FurnitureEdit | InSteps | Refused,
): HomeOutcome {
  const found = findFloor(home, storey);
  if (found.refusal) {
    return found;
  }
  const edit = editFor(found);
  if ("refusal" in edit) {
    return edit;
  }
  return arrangeFloor(home, found, "steps" in edit ? edit : { steps: [edit], inAll: edit }, units);
}

function arrangeFloor(
  home: Home,
  { level, floor }: LevelToChange,
  { steps, inAll }: InSteps,
  units: Units,
): HomeOutcome {
  const arranged = arrangeAll(floor, steps);
  if (arranged.refusal) {
    const { refusal } = arranged;
    return refuse(describeRefusal(refusal, pieceIn(inAll, floor.onShow.pieces), units), inTheWayOf(refusal, units));
  }
  const { arrangement } = arranged;
  const floors = home.floors.map((one) =>
    one.storey === level.storey && one.arrangement !== arrangement ? { ...one, arrangement } : one,
  );
  return {
    refusal: null,
    home: arrangement === floor.saved ? home : withContent(home, { ...home, floors }),
    change: { words: describeEdit(inAll, floor, units), storey: level.storey, ids: idsIn(inAll) },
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
