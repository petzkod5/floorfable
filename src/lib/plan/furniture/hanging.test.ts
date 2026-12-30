import { describe, expect, it } from "vitest";

import { around, rect } from "../../../test/homes.ts";
import { applianceOf, floorOf } from "../../../test/kitchens.ts";
import { drawHome, spotIn } from "../../../test/turned-homes.ts";
import type { ArrangedPiece } from "../../arrangement.ts";
import { misplacedOn, placeOf, refusalAt } from "./arrange.ts";
import type { FloorToArrange } from "./arrange.ts";
import { FIRST_CABINET, inches, refit, sizeFor } from "./cabinets.ts";
import type { CabinetType } from "./cabinets.ts";
import { describeRefusal } from "./describe-arranging.ts";
import { newCabinetPiece } from "./new-piece.ts";
import { snapToWall } from "./snap-to-wall.ts";

function kitchen(pieces: ArrangedPiece[] = []): FloorToArrange {
  const plan = drawHome({
    walls: around(rect(0, 0, 5, 4)),
    windows: [[3, 0, 4, 0]],
    doors: [[3, 4, 3.9, 4]],
    rooms: [["Kitchen", "kitchen", ...rect(0, 0, 5, 4)]],
  });
  return floorOf(plan, pieces);
}

function cabinetAt(
  type: CabinetType,
  [x, z]: [number, number],
  inInches: [number, number],
  bottom?: number,
): ArrangedPiece {
  const [width, height] = inInches;
  const size = sizeFor(type, { width: inches(width), height: inches(height), depth: 0.3 });
  const fitted = newCabinetPiece(refit(FIRST_CABINET, type, size));
  const place = { at: spotIn([5, 4], 0)(x, z), angle: z > 2 ? Math.PI : 0 };
  return { ...fitted, ...place, ...(bottom !== undefined && { bottom }) };
}

function wordsFor(piece: ArrangedPiece, on = kitchen()): string | null {
  const refusal = refusalAt(on, piece, placeOf(piece, on));
  return refusal && describeRefusal(refusal, piece, "ft");
}

describe("hanging a wall cabinet", () => {
  it("goes above what is lower, and nowhere that it meets another piece", () => {
    const base = cabinetAt("base", [1, 0.39], [24, 34.5]);
    const tall = cabinetAt("tall", [2, 0.24], [24, 84]);
    const upper = cabinetAt("wall", [1, 0.24], [24, 30]);
    const on = kitchen([base, tall]);
    const both = kitchen([base, tall, upper]);

    expect([...misplacedOn(both)]).toStrictEqual([]);
    expect(wordsFor(cabinetAt("wall", [1.3, 0.24], [24, 12], 1.5), both)).toBe(
      'That overlaps another 24" wall cabinet',
    );
    expect(wordsFor(cabinetAt("wall", [1.7, 0.24], [24, 30]), on)).toBe('That overlaps the 24" tall cabinet');
    expect(wordsFor(cabinetAt("base", [1.3, 0.39], [36, 34.5]), kitchen([upper]))).toBeNull();
  });

  it("needs a wall behind the whole back, up to the ceiling", () => {
    const small: [number, number] = [18, 12];
    const on = kitchen();
    const free = cabinetAt("wall", [1, 1], [24, 30]);

    expect({
      middle: wordsFor(cabinetAt("wall", [2.5, 1.9], [24, 30])),
      window: wordsFor(cabinetAt("wall", [3.5, 0.24], small)),
      partOfWindow: wordsFor(cabinetAt("wall", [2.9, 0.24], small)),
      underWindow: wordsFor(cabinetAt("wall", [3.5, 0.24], small, 0.5)),
      doorway: wordsFor(cabinetAt("wall", [3.45, 3.76], small)),
      aboveDoor: wordsFor(cabinetAt("wall", [3.45, 3.76], small, 2.0574)),
      ceiling: wordsFor(cabinetAt("wall", [1, 0.24], [24, 42], 1.5)),
      snapped: refusalAt(on, free, snapToWall(on, free, { at: spotIn([5, 4], 0)(1, 1), angle: 0 })),
    }).toStrictEqual({
      middle: "That needs a wall behind it",
      window: "That needs a wall behind it",
      partOfWindow: "That needs a wall behind it",
      underWindow: null,
      doorway: "That needs a wall behind it",
      aboveDoor: null,
      ceiling: "That doesn't fit under the ceiling",
      snapped: null,
    });

    const aboveDoor = kitchen([cabinetAt("wall", [3.45, 3.76], small, 2.0574)]);

    expect([...misplacedOn(aboveDoor)]).toStrictEqual([]);
  });

  it("goes for microwaves and hoods too, and all of them fit under the ceiling", () => {
    const on = kitchen();
    const hanging = [
      applianceOf("hanging-microwave", 30),
      applianceOf("compact-hanging-microwave", 24),
      applianceOf("under-cabinet-hood", 36),
      applianceOf("chimney-hood", 48),
    ];
    const wordsAt = (piece: ArrangedPiece, x: number, z: number): string | null =>
      wordsFor({ ...piece, ...snapToWall(on, piece, { at: spotIn([5, 4], 0)(x, z), angle: 0 }) }, on);

    expect(
      hanging.map((piece) => [wordsAt(piece, 1, 0.4), wordsAt(piece, 3.5, 0.4), wordsAt(piece, 2.5, 2)]),
    ).toStrictEqual(hanging.map(() => [null, "That needs a wall behind it", "That needs a wall behind it"]));
  });
});
