import { Box3, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { HINGES } from "../../../lib/plan/furniture/cabinets.ts";
import type { ShowerSide, ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import {
  BENCH_KINDS,
  benchesFor,
  benchOutline,
  ROOM_TO_STAND,
  withBenchThatFits,
} from "../../../lib/plan/furniture/shower-benches.ts";
import type { ShowerBench } from "../../../lib/plan/furniture/shower-benches.ts";
import { frontOf, gapBehind, insideOf, POST, TILED_WALL } from "../../../lib/plan/furniture/shower-layout.ts";
import { entrancesFor, FIRST_SHOWER, SHOWER_ENTRANCES, SHOWER_LENGTHS } from "../../../lib/plan/furniture/showers.ts";
import { TUB_ENTRANCES, TUB_LENGTHS } from "../../../lib/plan/furniture/tubs.ts";
import { isInside } from "../../../lib/plan/geometry.ts";
import type { Bounds, Spot } from "../../../lib/plan/geometry.ts";
import { GLASS } from "./shower-layout.ts";
import { showerShape } from "./shower-shape.ts";
import { waterParts } from "./shower-walls.ts";

const MILLIMETER = 0.001;
const LONGEST_HANDLE = 0.07;
const STEP_IN = 0.25;
const STANDING = { type: "fitted-shower", at: { x: 0, z: 0 }, angle: 0, bottom: 0 } as const;
const WALLS: ShowerSide[][] = [
  [],
  ["back"],
  ["left"],
  ["right"],
  ["back", "left"],
  ["back", "right"],
  ["left", "right"],
  ["back", "left", "right"],
];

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

function showersWithBench(): ShownShower[] {
  const sizes = SHOWER_LENGTHS.width.flatMap((width) =>
    SHOWER_LENGTHS.depth.map((depth) => ({ ...FIRST_SHOWER.size, width, depth })),
  );
  const benches = BENCH_KINDS.flatMap((kind) => HINGES.map((side) => ({ kind, side })));
  const fronts = SHOWER_ENTRANCES.flatMap((entrance) => HINGES.map((fixedSide) => ({ entrance, fixedSide })));
  return sizes.flatMap((size) =>
    benches
      .filter(({ kind }) => benchesFor(size).includes(kind))
      .flatMap((bench) =>
        fronts.flatMap((front) =>
          WALLS.map((walls): ShownShower => ({
            ...withBenchThatFits({ ...FIRST_SHOWER, ...front, size, bench }),
            ...STANDING,
            ...size,
            walledSides: walls.map((side) => ({ side, gap: 0 })),
          })),
        ),
      ),
  );
}

function faultsOf(shower: ShownShower): string[] {
  const { bench } = shower;
  if (!bench) {
    return ["lost its bench"];
  }
  const outline = benchOutline(shower, bench);
  const room = roomBeside(shower, bench);
  const faults: [string, boolean][] = [
    ["stands in the entrance", isTouching(wayIn(shower), outline)],
    ["stands under the valve or the head", waterAreas(shower).some((area) => isTouching(area, outline))],
    ["leaves no room to stand", isTouching(room, outline) || room.top < insideOf(shower).back + GLASS],
  ];
  return faults.flatMap(([fault, isFound]) => (isFound ? [fault] : []));
}

function wayIn(shower: ShownShower): Bounds {
  const { from: left, to: right, front: bottom } = insideOf(shower);
  const { fixed } = frontOf(shower);
  const open = { left, right, top: bottom - STEP_IN, bottom };
  if (!fixed) {
    return open;
  }
  return fixed.from - left < right - fixed.to ? { ...open, left: fixed.to } : { ...open, right: fixed.from };
}

function waterAreas(shower: ShownShower): Bounds[] {
  return waterParts(shower).map((part) => {
    part.computeBoundingBox();
    const { min, max } = part.boundingBox ?? new Box3();
    return { left: min.x, right: max.x, top: min.z, bottom: max.z };
  });
}

function roomBeside(shower: ShownShower, { side }: ShowerBench): Bounds {
  const farSide = side === "left" ? "right" : "left";
  const edge = shower.width / 2 - (gapBehind(shower, farSide) === null ? (POST + GLASS) / 2 : TILED_WALL);
  const bottom = insideOf(shower).front - frontOf(shower).apart - GLASS / 2;
  const across =
    farSide === "right" ? { left: edge - ROOM_TO_STAND, right: edge } : { left: -edge, right: ROOM_TO_STAND - edge };
  return { ...across, top: bottom - ROOM_TO_STAND, bottom };
}

function isTouching({ left, right, top, bottom }: Bounds, outline: Spot[]): boolean {
  const steps = Array.from({ length: 21 }, (_, step) => step / 20);
  return steps.some((across) =>
    steps.some((down) => isInside({ x: left + (right - left) * across, z: top + (bottom - top) * down }, outline)),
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

  it("keep every bench out of the entrance and from under the valve, with room to stand", () => {
    const showers = showersWithBench();
    const faults = showers.flatMap((shower) => faultsOf(shower).map((fault) => ({ fault, ...shower })));

    expect(showers.length).toBeGreaterThan(0);
    expect(faults).toStrictEqual([]);
  });
});
