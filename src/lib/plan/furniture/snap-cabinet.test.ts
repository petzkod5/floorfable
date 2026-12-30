import { describe, expect, it } from "vitest";

import { around, rect } from "../../../test/homes.ts";
import { applianceOf, floorOf } from "../../../test/kitchens.ts";
import { drawHome, spotIn } from "../../../test/turned-homes.ts";
import type { ArrangedPiece } from "../../arrangement.ts";
import { itemAt } from "../../item-at.ts";
import { cornersOf, footprint } from "../box.ts";
import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import { arrange, asShown, misplacedOn } from "./arrange.ts";
import type { FloorToArrange, FurnitureEdit, Place } from "./arrange.ts";
import { FIRST_CABINET, FIRST_STYLE, inches, refit, sizeFor } from "./cabinets.ts";
import type { CabinetType, Countertop } from "./cabinets.ts";
import { withCoveredSides } from "./countertop-sides.ts";
import { liningUp } from "./line-up.ts";
import { newCabinetPiece, newPiece } from "./new-piece.ts";

const ROOM: [number, number] = [6, 5];
const FACE = 0.06;
const MILLIMETER = 0.001;
const SLANT = 30;
const WALNUT: Countertop = { material: "wood", color: "#664632", edge: "rounded" };
const DISHWASHERS = new Set([18, 24]);

function kitchen(degrees = 0): FloorToArrange {
  const plan = drawHome(
    {
      walls: around(rect(0, 0, ...ROOM)),
      windows: [[2.6, 0, 3.4, 0]],
      rooms: [["Kitchen", "kitchen", ...rect(0, 0, ...ROOM)]],
    },
    degrees,
  );
  return floorOf(plan);
}

function cabinet(type: CabinetType, width: number): ArrangedPiece {
  const size = sizeFor(type, { ...FIRST_CABINET.size, width: inches(width) });
  return newCabinetPiece(refit(FIRST_CABINET, type, size));
}

function inRow(width: number): ArrangedPiece {
  if (DISHWASHERS.has(width)) {
    return applianceOf("dishwasher", width);
  }
  const size = sizeFor("base", { ...FIRST_CABINET.size, width: inches(width) });
  return newCabinetPiece({ ...FIRST_CABINET, size, style: { ...FIRST_STYLE, countertop: WALNUT } });
}

function dragTo(floor: FloorToArrange, id: string, at: Spot): FloorToArrange {
  const piece = itemAt(
    floor.onShow.pieces.filter((one) => one.id === id),
    0,
  );
  const place = liningUp(floor, piece)({ at, angle: 0 }, false);
  return edited(floor, { kind: "move", id, ...place });
}

function edited(floor: FloorToArrange, edit: FurnitureEdit): FloorToArrange {
  const arranged = arrange(floor, edit);
  if (arranged.refusal || !arranged.arrangement) {
    throw new Error(`Refused because of ${arranged.refusal?.because ?? "nothing"}`);
  }
  return { ...floor, onShow: arranged.arrangement };
}

function lastOn(floor: FloorToArrange): { x: number; bottom: number } {
  const { at, bottom } = asShown(itemAt(floor.onShow.pieces, floor.onShow.pieces.length - 1), floor);
  return { x: at.x, bottom };
}

function put(floor: FloorToArrange, piece: ArrangedPiece, place: Place): FloorToArrange {
  return edited(floor, { kind: "add", piece, ...place });
}

function drop(floor: FloorToArrange, piece: ArrangedPiece, at: Spot): FloorToArrange {
  return put(floor, piece, liningUp(floor, piece)({ at, angle: 0 }, false));
}

function straightIn(inRoom: (x: number, z: number) => Spot): number {
  const [from, to] = [inRoom(0, 0), inRoom(0, 1)];
  return Math.atan2(to.x - from.x, to.z - from.z);
}

function cornersOn(floor: FloorToArrange): Spot[][] {
  return floor.onShow.pieces.map((piece) => cornersOf(footprint(asShown(piece, floor))));
}

function gapBetween(first: Spot[], second: Spot[]): number {
  return Math.min(...first.flatMap((spot) => second.map((other) => distance(spot, other))));
}

describe("lining cabinets up", () => {
  it("closes a row with two dishwashers under one countertop, against the wall and after a fridge", () => {
    const inRoom = spotIn(ROOM, 0);
    const misses = [0.1, -0.1, 0.1, -0.1, 0.1, -0.1];
    let floor = kitchen();
    let end = FACE;
    for (const [index, width] of [9, 12, 15, 18, 24, 30].entries()) {
      const middle = end + inches(width) / 2 + itemAt(misses, index);
      floor = drop(floor, inRow(width), inRoom(middle, 0.4));
      end += inches(width);
    }
    const fridge = newPiece("fridge");
    const { width: fridgeWidth } = asShown(fridge, floor);
    floor = drop(floor, fridge, inRoom(end + fridgeWidth / 2 + 0.1, 0.45));
    const afterFridge = end + fridgeWidth;
    floor = drop(floor, cabinet("base", 24), inRoom(afterFridge + 0.4, 0.5));
    const corners = cornersOn(floor);
    const row = corners.slice(0, 6);

    expect(distance(itemAt(itemAt(row, 0), 0), inRoom(FACE, FACE))).toBeLessThan(MILLIMETER);
    expect(distance(itemAt(itemAt(row, 5), 1), inRoom(end, FACE))).toBeLessThan(MILLIMETER);
    expect(Math.max(...row.slice(1).map((next, index) => gapBetween(itemAt(row, index), next)))).toBeLessThan(
      MILLIMETER,
    );
    expect(
      withCoveredSides(
        floor.onShow.pieces.map((piece) => asShown(piece, floor)),
        [],
      ).filter(({ type }) => type === "appliance"),
    ).toMatchObject([...DISHWASHERS].map(() => ({ countertop: WALNUT, coveredSides: ["right", "left"] })));
    expect(Math.abs(inRoom(end, FACE).x - itemAt(itemAt(corners, 6), 0).x)).toBeLessThan(MILLIMETER);
    expect(distance(itemAt(itemAt(corners, 7), 0), inRoom(afterFridge, FACE))).toBeLessThan(MILLIMETER);
  });

  it.each([
    { corner: "corner-base", next: "base", width: 36 },
    { corner: "corner-wall", next: "wall", width: 24 },
  ] as const)(
    "turns a $corner into every corner of a slanted room and goes on beside it",
    ({ corner, next, width }) => {
      const inRoom = spotIn(ROOM, SLANT);
      const [wide, deep] = ROOM;
      const past = FACE + inches(width) + inches(24) / 2 + 0.1;
      const corners: [number, number][] = [
        [0, 0],
        [wide, 0],
        [wide, deep],
        [0, deep],
      ];
      const results = corners.map(([left, top]) => {
        const at = (x: number, z: number): Spot => inRoom(Math.abs(left - x), Math.abs(top - z));
        let floor = drop(kitchen(SLANT), cabinet(corner, width), at(0.7, 0.6));
        floor = drop(floor, cabinet(next, 24), at(past, 0.3));
        floor = drop(floor, cabinet(next, 24), at(0.3, past));
        const [square = [], ...sides] = cornersOn(floor);
        const gaps = [gapBetween(square, [at(FACE, FACE)]), ...sides.map((side) => gapBetween(square, side))];
        return { isFlush: Math.max(...gaps) < MILLIMETER, misplaced: misplacedOn(floor).size };
      });

      expect(results).toStrictEqual(corners.map(() => ({ isFlush: true, misplaced: 0 })));
    },
  );

  it.each([
    ["range", applianceOf("slide-in-range", 30)],
    [
      "cooktop",
      newCabinetPiece({ ...FIRST_CABINET, size: { ...FIRST_CABINET.size, width: inches(30) }, cooktop: "gas" }),
    ],
  ])("centers a hood above a narrower %s", (_, below) => {
    const inRoom = spotIn(ROOM, 0);
    const withRange = drop(kitchen(), below, inRoom(1.2, 0.5));
    const range = lastOn(withRange);
    const hood = lastOn(drop(withRange, applianceOf("chimney-hood", 36), { x: range.x + 0.2, z: inRoom(0, 0.4).z }));

    expect(hood.x).toBeCloseTo(range.x);
    expect(hood.bottom).toBe(inches(60));
  });

  it("hangs a microwave flush under the cabinet above, for as long as that is there", () => {
    const inRoom = spotIn(ROOM, 0);
    const above = cabinet("wall", 30);
    const microwave = applianceOf("hanging-microwave", 30);
    const withCabinet = drop(kitchen(), above, inRoom(1.2, 0.3));
    const both = drop(withCabinet, microwave, inRoom(1.3, 0.4));
    const alone = edited(both, { kind: "remove", id: above.id });
    const away = dragTo(both, microwave.id, inRoom(4.5, 0.4));
    const awayAlone = dragTo(alone, microwave.id, inRoom(4.5, 0.4));

    expect(lastOn(both).x).toBeCloseTo(lastOn(withCabinet).x);
    expect([both, away, alone, awayAlone].map((floor) => lastOn(floor)).map(({ bottom }) => bottom)).toStrictEqual(
      [54 - 17, 49, 54 - 17, 54 - 17].map((height) => inches(height)),
    );
  });

  it("builds an island free in the room, with a second row back to back", () => {
    const inRoom = spotIn(ROOM, SLANT);
    const place = (floor: FloorToArrange, piece: ArrangedPiece, at: Spot): FloorToArrange =>
      put(floor, piece, liningUp(floor, piece)({ at, angle: straightIn(inRoom) }, false));
    let floor = place(kitchen(SLANT), cabinet("drawer-base", 36), inRoom(3, 2.6));
    floor = place(floor, cabinet("base", 24), inRoom(3 + inches(30) + 0.1, 2.7));
    floor = place(floor, cabinet("base", 24), inRoom(3 - inches(6) + 0.1, 2.6 - inches(24) - 0.08));
    floor = place(floor, cabinet("drawer-base", 36), inRoom(3 + inches(24) - 0.1, 2.6 - inches(24) + 0.05));
    const ends = [3 - inches(18), 3 + inches(42)] as const;
    const [near, far] = [2.6 + inches(12), 2.6 - inches(36)];
    const outline = [inRoom(ends[0], near), inRoom(ends[1], near), inRoom(ends[0], far), inRoom(ends[1], far)];

    expect(outline.map((corner) => gapBetween([corner], cornersOn(floor).flat()) < MILLIMETER)).toStrictEqual(
      outline.map(() => true),
    );
    expect(misplacedOn(floor).size).toBe(0);
  });

  it("follows the pointer where the place beside another cabinet is refused, and with Alt", () => {
    const inRoom = spotIn(ROOM, 0);
    const blocked = put(drop(kitchen(), cabinet("base", 24), inRoom(2, 0.4)), newPiece("plant"), {
      at: inRoom(2.9, 0.3),
      angle: 0,
    });
    const base = cabinet("base", 24);
    const wanted = { at: inRoom(2.7, 0.8), angle: 0 };

    expect(liningUp(blocked, base)(wanted, false).at).toStrictEqual(wanted.at);
    expect(liningUp(kitchen(), base)(wanted, true)).toStrictEqual(wanted);
    expect(liningUp(kitchen(), newPiece("sofa"))(wanted, false)).toStrictEqual(wanted);
  });
});
