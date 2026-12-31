import { describe, expect, it } from "vitest";

import { around, rect } from "../../test/homes.ts";
import { drawHome } from "../../test/turned-homes.ts";
import { createSampleHome, makeHome } from "../home/home.ts";
import type { OpenHome } from "../home/home.ts";
import { floorToArrange } from "../house/floor-to-arrange.ts";
import { itemAt } from "../item-at.ts";
import { cornersOf, footprint } from "../plan/box.ts";
import { asShown, misplacedOn } from "../plan/furniture/arrange.ts";
import { CABINETS } from "../plan/furniture/cabinets.ts";
import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { FreePlaces } from "./looks.ts";
import { performAction } from "./perform.ts";

type Row = { type: "base" | "wall"; corner: "corner-base" | "corner-wall" };

const KITCHEN = rect(0, 0, 6, 5);
const SLANT = 17.3;
const MILLIMETER = 0.001;
const CORNERS = [0, 1, 2, 3];
const ROWS: Row[] = [
  { type: "base", corner: "corner-base" },
  { type: "wall", corner: "corner-wall" },
];

function emptyKitchen(): OpenHome {
  const plan = drawHome({ walls: around(KITCHEN), rooms: [["Kitchen", "kitchen", ...KITCHEN]] }, SLANT);
  const { floors, ...sample } = createSampleHome();
  const floor = { ...itemAt(floors, 0), storey: 0, plan, arrangement: { version: 1 as const, pieces: [] } };
  return {
    home: makeHome({ ...sample, floors: [floor] }),
    view: { units: "ft", sun: { on: false, settings: null } },
  };
}

function cabinet(type: keyof typeof CABINETS): object {
  return { kind: "cabinet", type, size: CABINETS[type].usual };
}

function placesFor(opened: OpenHome, piece: object): FreePlaces["places"] {
  const outcome = performAction(opened, "find-free-places", { floor: 0, room: "kitchen", piece });
  return outcome.kind === "answered" && "places" in outcome.answer ? outcome.answer.places : [];
}

function add(opened: OpenHome, item: object, where: object): OpenHome {
  const outcome = performAction(opened, "add-furniture", { floor: 0, item, ...where });
  if (outcome.kind !== "changed") {
    throw new Error(`Nothing was added: ${JSON.stringify(outcome)}`);
  }
  return outcome.opened;
}

function addBoth(opened: OpenHome, item: object, [one, other]: [object, object]): OpenHome {
  return add(add(opened, item, one), item, other);
}

function placeOnly(place: FreePlaces["places"][number] | undefined): object {
  return { at: place?.at, angle: place?.angle };
}

function addAtChoice(opened: OpenHome, item: object, choice: number): OpenHome {
  const { at, angle } = itemAt(placesFor(opened, item), choice);
  return add(opened, item, { id: `piece ${choice}`, at, angle });
}

function isFlush({ home: { house } }: OpenHome): boolean {
  const floor = floorToArrange(house, house.ground);
  const pieces = floor.onShow.pieces.map((piece) => cornersOf(footprint(asShown(piece, floor))));
  const gapToOthers = (piece: Spot[]): number =>
    Math.min(
      ...pieces
        .filter((other) => other !== piece)
        .flatMap((other) => other.flatMap((spot) => piece.map((corner) => distance(spot, corner)))),
    );
  return misplacedOn(floor).size === 0 && pieces.every((piece) => gapToOthers(piece) < MILLIMETER);
}

describe("a row of cabinets", () => {
  it.each(ROWS)("goes on flush from both sides of a $corner in every corner of a slanted room", ({ type, corner }) => {
    const next = cabinet(type);
    const results = CORNERS.map((choice) => {
      const start = addAtChoice(emptyKitchen(), cabinet(corner), choice);
      const [one, other] = placesFor(start, next);
      const withAnswers = addBoth(start, next, [placeOnly(one), placeOnly(other)]);
      const id = `piece ${choice}`;
      const withBeside = addBoth(start, next, [{ beside: { id, side: "left" } }, { beside: { id, side: "right" } }]);
      return [isFlush(withAnswers), isFlush(withBeside)];
    });

    expect(results).toStrictEqual(CORNERS.map(() => [true, true]));
  });
});
