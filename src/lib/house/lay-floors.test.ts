import { describe, expect, it } from "vitest";

import { familyHome } from "../../test/sample-house.ts";
import type { FloorArea } from "../plan/flooring/flooring.ts";
import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { floorPieces } from "./floor-pieces.ts";
import { layFloors } from "./lay-floors.ts";
import type { LaidShape } from "./lay-floors.ts";

const STEP = 0.13;
const ACROSS: FloorArea = {
  id: "across",
  storey: 0,
  material: "tile",
  color: "#232527",
  corners: [
    { x: -8, z: -2.4 },
    { x: -5.8, z: -2.4 },
    { x: -5.8, z: -0.8 },
    { x: -6.9, z: -0.8 },
    { x: -6.9, z: 0.8 },
    { x: -8, z: 0.8 },
  ],
};

function materialsAt(shapes: LaidShape[], spot: Spot): string[] {
  return shapes.flatMap(({ finish, outlines }) =>
    outlines.filter((outline) => isInside(spot, outline)).map(() => finish?.material ?? "usual"),
  );
}

function wantedAt(spot: Spot): string[] {
  return [isInside(spot, ACROSS.corners) ? "tile" : "usual"];
}

describe("laying areas over the floors of rooms", () => {
  it("lays an L-shaped area across two rooms on exactly its own part, without an overlap", () => {
    const { ground } = familyHome().house;
    const pieces = floorPieces(ground, []);
    const shapes = layFloors(pieces, { holes: [], wells: [], finishes: [], areas: [ACROSS] });
    const spots = Array.from({ length: 40 * 40 }, (_, index) => ({
      x: -8.5 + STEP * (index % 40),
      z: -4.2 + STEP * Math.floor(index / 40),
    }));
    const found = spots.map((spot) => materialsAt(shapes, spot));

    expect(found).toStrictEqual(spots.map((spot) => wantedAt(spot)));
    expect(shapes.filter(({ finish }) => finish).map(({ name }) => name)).toStrictEqual(["Dining room", "Living room"]);
  });
});
