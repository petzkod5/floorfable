import { describe, expect, it } from "vitest";

import { itemAt } from "../item-at.ts";
import { buildPlan } from "../plan/build.ts";
import { isInside } from "../plan/geometry.ts";
import { between } from "../plan/path.ts";
import type { Point } from "../plan/path.ts";
import { distanceToWall, WALL_HEIGHT } from "../plan/walls.ts";
import { box, sketchFrom } from "../sample-sketch.ts";
import type { Feet } from "../sample-sketch.ts";
import type { Face } from "./faces.ts";
import { buildHouse } from "./house.ts";
import type { House } from "./house.ts";
import { ROOF_SHAPES } from "./roof-plan.ts";
import type { RoofPlan } from "./roof-plan.ts";

const OUTLINES: Record<string, Feet[]> = {
  "a rectangle with a porch": box(0, 0, 40, 24),
  L: [...box(0, 0, 40, 14).slice(0, 3), [18, 14], [18, 34], [0, 34]],
  T: [...box(0, 0, 42, 14).slice(0, 3), [28, 14], [28, 32], [14, 32], [14, 14], [0, 14]],
  U: [...box(0, 0, 44, 32).slice(0, 3), [30, 32], [30, 14], [14, 14], [14, 32], [0, 32]],
  "a bay window": [...box(0, 0, 36, 24).slice(0, 3), [24, 24], [21, 28], [15, 28], [12, 24], [0, 24]],
  "a cut corner": [
    [0, 0],
    [28, 0],
    [38, 10],
    [38, 28],
    [0, 28],
  ],
};
const PITCHES = [4, 6, 8, 12];
const STEPS = Array.from({ length: 25 }, (_, step) => step / 24);

function homeWith(outline: Feet[], roof: RoofPlan): House {
  const { outerWall, room, span } = sketchFrom([0, 0]);
  const plan = buildPlan({
    problem: null,
    dimensions: [span(10, [0, 0], [10, 0])],
    estimated_width_meters: null,
    walls: outline.map((corner, index) => outerWall(corner, itemAt(outline, (index + 1) % outline.length))),
    openings: [],
    rooms: [
      room("Room", "living", ...outline),
      ...(outline.length === 4 ? [room("Front porch", "outdoor", ...box(10, 24, 30, 32))] : []),
    ],
    stairs: [],
    notes: [],
  });
  return buildHouse([{ name: "Main floor", storey: 0, plan }], roof);
}

function spotsOn(face: Face): Point[] {
  const first = itemAt(face, 0);
  return face.slice(2).flatMap((third, index) =>
    STEPS.flatMap((share) => {
      const across = between(itemAt(face, index + 1), third, share);
      return STEPS.map((reach) => between(first, across, reach));
    }),
  );
}

function showsInTheRoom({ ground: { placed }, roofs: { shingles, trim } }: House): boolean {
  const { corners } = itemAt(placed.rooms, 0);
  return [...shingles, ...trim]
    .flatMap((face) => spotsOn(face))
    .filter(({ y }) => y < WALL_HEIGHT)
    .some(
      (spot) =>
        isInside(spot, corners) && placed.walls.every((wall) => distanceToWall(spot, wall) > wall.thickness / 2),
    );
}

describe("findRoofs", () => {
  it("keeps every roof above the ceilings of the rooms below it", () => {
    const failed = Object.entries(OUTLINES).flatMap(([name, outline]) =>
      ROOF_SHAPES.flatMap((shape) =>
        PITCHES.filter((pitch) => showsInTheRoom(homeWith(outline, { shape, pitch, ridge: null }))).map(
          (pitch) => `${name}, ${shape}, ${pitch} in 12`,
        ),
      ),
    );

    expect(failed).toStrictEqual([]);
  });
});
