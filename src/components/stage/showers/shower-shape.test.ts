import { Box3, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { HINGES } from "../../../lib/plan/furniture/cabinets.ts";
import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { entrancesFor, FIRST_SHOWER, SHOWER_LENGTHS } from "../../../lib/plan/furniture/showers.ts";
import { TUB_ENTRANCES, TUB_LENGTHS } from "../../../lib/plan/furniture/tubs.ts";
import { showerShape } from "./shower-shape.ts";

const MILLIMETER = 0.001;
const LONGEST_HANDLE = 0.07;
const STANDING = { type: "fitted-shower", at: { x: 0, z: 0 }, angle: 0, bottom: 0 } as const;

function isTrueSize(shower: ShownShower): boolean {
  const { width, height, depth, entrance } = shower;
  const shape = showerShape(shower);
  shape.computeBoundingBox();
  const { min, max } = shape.boundingBox ?? new Box3();
  const beyond = max.z - depth / 2;
  max.z = depth / 2;
  return (
    min.distanceTo(new Vector3(-width / 2, 0, -depth / 2)) < MILLIMETER &&
    max.distanceTo(new Vector3(width / 2, height, depth / 2)) < MILLIMETER &&
    beyond > -MILLIMETER &&
    beyond < (["open", "tub", "tub-screen"].includes(entrance) ? MILLIMETER : LONGEST_HANDLE)
  );
}

describe("glass shower models", () => {
  it("have the size of every shower on sale with each of its entrances, and only a handle sticks out", () => {
    const showers = SHOWER_LENGTHS.width.flatMap((width) =>
      SHOWER_LENGTHS.depth.flatMap((depth) =>
        entrancesFor(width).map((entrance): ShownShower => ({
          ...FIRST_SHOWER,
          ...STANDING,
          ...FIRST_SHOWER.size,
          width,
          depth,
          entrance,
        })),
      ),
    );

    expect(showers.length).toBeGreaterThan(SHOWER_LENGTHS.width.length);
    expect(showers.filter((shower) => !isTrueSize(shower))).toStrictEqual([]);
  });

  it("have the size of every bathtub on sale with each choice of glass and the shower head on either side", () => {
    const looks = TUB_ENTRANCES.flatMap((entrance) =>
      HINGES.map((fixedSide) => ({ ...FIRST_SHOWER, ...STANDING, entrance, fixedSide })),
    );
    const sizes = TUB_LENGTHS.width.flatMap((width) =>
      TUB_LENGTHS.depth.map((depth) => ({ ...FIRST_SHOWER.size, width, depth })),
    );
    const tubs = sizes.flatMap((size) => looks.map((look): ShownShower => ({ ...look, ...size })));

    expect(tubs).toHaveLength(36);
    expect(tubs.filter((tub) => !isTrueSize(tub))).toStrictEqual([]);
  });
});
