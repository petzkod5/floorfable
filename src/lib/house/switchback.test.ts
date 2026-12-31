import { describe, expect, it } from "vitest";

import { itemAt } from "../item-at.ts";
import { cornersOf } from "../plan/box.ts";
import { buildPlan } from "../plan/build.ts";
import { polygonArea } from "../plan/geometry.ts";
import type { Point } from "../plan/path.ts";
import { DOOR_TOP, WINDOW_SILL } from "../plan/walls.ts";
import { box, sketchFrom } from "../sample-sketch.ts";
import type { Feet } from "../sample-sketch.ts";
import { dividerFaces } from "./dividers.ts";
import { floorPieces } from "./floor-pieces.ts";
import { buildHouse } from "./house.ts";
import { STOREY_HEIGHT } from "./level.ts";
import { groundsOf, walk } from "./walk-house.ts";

const FOOT = 0.3;
const { outerWall, innerWall, opening, room, stair } = sketchFrom([0, 0]);
const turningAtOnePoint: Feet[] = [
  [11, 1.8],
  [2, 3.6],
  [11, 5.4],
];

function storey(way: "up" | "down") {
  const shell = {
    problem: null,
    estimated_width_meters: 30 * FOOT,
    notes: [],
    dimensions: [],
    walls: [
      outerWall([0, 0], [30, 0]),
      outerWall([30, 0], [30, 20]),
      outerWall([30, 20], [0, 20]),
      outerWall([0, 20], [0, 0]),
      innerWall([0, 7.2], [12, 7.2]),
    ],
    openings: way === "up" ? [opening("window", [0, 2], [0, 5])] : [],
    rooms: [
      room("Stairs", "hallway", ...box(0, 0, 12, 7.2)),
      room("Family room", "living", [12, 0], [30, 0], [30, 20], [0, 20], [0, 7.2], [12, 7.2]),
      room("Kitchen", "kitchen", ...box(20, 0, 30, 8)),
    ],
    stairs: [stair(way, ...turningAtOnePoint)],
  };
  return buildPlan(shell);
}

const house = buildHouse([
  { name: "Main floor", storey: 0, plan: storey("up") },
  { name: "Upstairs", storey: 1, plan: storey("down") },
]);
const main = itemAt(house.levels, 0);

function walkBy(from: Point, ...stops: Feet[]): Point {
  let at = from;
  for (const [x, z] of stops) {
    at = walk(at, { x: x * FOOT - 4.5 - at.x, z: z * FOOT - 3 - at.z }, groundsOf(house, []));
  }
  return at;
}

describe("a stair that turns back at a landing read as one point", () => {
  it("can be walked up and down again", () => {
    const top = walkBy({ x: 14 * FOOT - 4.5, z: 1.8 * FOOT - 3, y: 0 }, [2, 1.8], [2, 5.4], [14, 5.4]);

    expect(top.y).toBe(STOREY_HEIGHT);
    expect(walkBy(top, [2, 5.4], [2, 1.8], [14, 1.8]).y).toBe(0);
  });

  it("reaches the walls on both sides", () => {
    const { ramps } = itemAt(house.stairs, 0);
    const across = ramps.flatMap((ramp) => cornersOf(ramp.box)).map(({ z }) => z);

    expect(Math.min(...across)).toBeLessThan(-3 + 0.1);
    expect(Math.max(...across)).toBeGreaterThan(7.2 * FOOT - 3 - 0.1);
  });

  it("has its window as high above the landing as others are above a floor, without adding one upstairs", () => {
    const upstairs = itemAt(house.levels, 1);
    const landing = itemAt(itemAt(house.stairs, 0).ramps, 1).high;
    const [window] = main.placed.walls.flatMap(({ openings }) => openings);
    const [above] = upstairs.placed.walls.flatMap(({ fromBelow = [] }) => fromBelow);

    expect(window?.raised).toStrictEqual({ bottom: landing + WINDOW_SILL, top: landing + DOOR_TOP });
    expect(above?.raised?.top).toBeCloseTo(landing + DOOR_TOP - STOREY_HEIGHT);
    expect(upstairs.plan.walls.flatMap(({ openings }) => openings)).toStrictEqual([]);
  });

  it("has no face without an area, which would leave the home without daylight", () => {
    const { dividers, skirting } = itemAt(house.stairs, 0);
    const places = dividerFaces([...dividers, ...skirting]).map(
      (face) => new Set(face.map(({ x, y, z }) => `${x} ${y} ${z}`)),
    );

    expect(places.length).toBeGreaterThan(0);
    expect(places.filter(({ size }) => size < 3)).toStrictEqual([]);
  });
});

describe("floorPieces", () => {
  it("lays one floor where rooms were read on top of each other", () => {
    const pieces = floorPieces(main, []);
    const areaOf = (name: string) =>
      pieces
        .filter((piece) => piece.name === name)
        .flatMap(({ outlines }) => outlines)
        .reduce((sum, outline) => sum + polygonArea(outline), 0);

    expect(areaOf("Kitchen")).toBeCloseTo(80 * FOOT ** 2, 0);
    expect(areaOf("Family room")).toBeCloseTo((600 - 80 - 12 * 7.2) * FOOT ** 2, 0);
  });
});
