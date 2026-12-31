import { describe, expect, it } from "vitest";

import { around, rect } from "../../test/homes.ts";
import { drawHome, spotIn } from "../../test/turned-homes.ts";
import type { ArrangedPiece } from "../arrangement.ts";
import { arrange, misplacedOn, placeOf, refusalAt } from "../plan/furniture/arrange.ts";
import { floorToArrange } from "./floor-to-arrange.ts";
import { buildHouse } from "./house.ts";

const MAIN_FLOOR = drawHome({
  walls: around(rect(0, 0, 8, 4)),
  doors: [[1, 4, 1.9, 4]],
  rooms: [
    ["Living", "living", ...rect(0, 0, 8, 4)],
    ["Terrace", "outdoor", ...rect(0, 4, 4, 8)],
    ["Covered porch", "outdoor", ...rect(4, 4, 8, 8)],
  ],
});
const UPSTAIRS = drawHome({
  walls: around(rect(0, 0, 8, 4)),
  rooms: [
    ["Bedroom", "bedroom", ...rect(0, 0, 4, 4)],
    ["Open to below", "other", ...rect(4, 0, 8, 4)],
  ],
});

function lampAt(x: number, z: number, height = 2.59): ArrangedPiece {
  return {
    id: "lamp",
    kind: "product",
    productId: "shop:lamp",
    optionId: "shop:lamp:brass",
    title: "Tall lamp",
    size: { width: 0.4, depth: 0.4, height },
    at: spotIn([8, 4], 0)(x, z),
    angle: 0,
    placedBy: "person",
  };
}

function homeWith(piece: ArrangedPiece): ReturnType<typeof floorToArrange> {
  const home = buildHouse([
    { name: "Main floor", storey: 0, plan: MAIN_FLOOR, arrangement: { version: 1, pieces: [piece] } },
    { name: "Upstairs", storey: 1, plan: UPSTAIRS },
  ]);
  return floorToArrange(home, home.ground);
}

describe("the ceilings over a floor", () => {
  it("keeps a product taller than the room out of the ceiling, but not from under the sky or an open floor", () => {
    const floor = homeWith(lampAt(2, 2));
    const reasonAt = (x: number, z: number, height?: number): string | undefined => {
      const lamp = lampAt(x, z, height);
      return refusalAt(floor, lamp, placeOf(lamp, floor))?.because;
    };

    expect({
      living: reasonAt(2, 2),
      asHighAsTheRoom: reasonAt(2, 2, 2.5),
      terrace: reasonAt(2, 6),
      porch: reasonAt(6, 6),
      openAbove: reasonAt(6, 2),
      throughBothFloors: reasonAt(6, 2, 5.4),
    }).toStrictEqual({
      living: "ceiling",
      asHighAsTheRoom: undefined,
      terrace: undefined,
      porch: "ceiling",
      openAbove: undefined,
      throughBothFloors: "ceiling",
    });
  });

  it("marks a saved product that is too tall, and lets a lower one take its place", () => {
    const floor = homeWith(lampAt(2, 2));

    expect([...misplacedOn(floor)]).toStrictEqual(["lamp"]);
    expect(arrange(floor, { kind: "swap", id: "lamp", piece: lampAt(0, 0, 1.85) }).refusal).toBeNull();
  });
});
