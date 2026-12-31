import { describe, expect, it } from "vitest";

import { buildHome, rect } from "../../../test/homes.ts";
import type { Line } from "../../../test/homes.ts";
import { furnishHouse } from "../../house/furnish-house.ts";
import { buildHouse } from "../../house/house.ts";
import type { ShownPiece } from "./catalog.ts";
import { newShowerPiece } from "./new-piece.ts";
import { FIRST_SHOWER } from "./showers.ts";

const OUTER_FACE = 0.1;
const { width, depth } = FIRST_SHOWER.size;
const SPARE = 0.03;
const ALCOVE_WALL = OUTER_FACE + width + SPARE + 0.06;

function walledSides(x: number, windows: Line[] = []): (string | number)[][] {
  const plan = buildHome({
    outer: rect(0, 0, 8, 5),
    inner: [[ALCOVE_WALL, 0, ALCOVE_WALL, 1.2]],
    windows,
    rooms: [["Bathroom", "bathroom", ...rect(0, 0, 8, 5)]],
  });
  const at = { x: x - 4, z: OUTER_FACE + depth / 2 - 2.5 };
  const pieces = [{ ...newShowerPiece(FIRST_SHOWER), at }];
  const house = buildHouse([{ name: "Main floor", storey: 0, plan, arrangement: { version: 1, pieces } }]);
  return furnishHouse(house)
    .flat()
    .flatMap((piece) => sidesOf(piece));
}

function sidesOf(piece: ShownPiece): (string | number)[][] {
  const { walledSides: sides = [] } = piece.type === "fitted-shower" ? piece : {};
  return sides.map(({ side, gap }) => [side, Number(gap.toFixed(3))]);
}

describe("the sides of a glass shower", () => {
  it("are tiled where a wall is and glass where none is or where a window would be covered", () => {
    const inAlcove = OUTER_FACE + width / 2;
    const inCorner = 8 - OUTER_FACE - width / 2;

    expect(walledSides(inAlcove)).toStrictEqual([
      ["back", 0],
      ["left", 0],
      ["right", SPARE],
    ]);
    expect(walledSides(inCorner)).toStrictEqual([
      ["back", 0],
      ["right", 0],
    ]);
    expect(walledSides(4)).toStrictEqual([["back", 0]]);
    expect(walledSides(inAlcove, [[0.5, 0, 1.2, 0]])).toStrictEqual([
      ["left", 0],
      ["right", SPARE],
    ]);
  });
});
