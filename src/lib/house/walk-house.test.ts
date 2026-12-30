import { describe, expect, it } from "vitest";

import { homeWithBasementDoors, waysOut } from "../../test/basement-doors.ts";
import { inFeet, levelsOf, sampleHouse } from "../../test/sample-house.ts";
import { itemAt } from "../item-at.ts";
import { FIRST_STYLE } from "../plan/furniture/cabinets.ts";
import { FIRST_SHOWER } from "../plan/furniture/showers.ts";
import { spanOf } from "../plan/path.ts";
import type { Point } from "../plan/path.ts";
import { furnishHouse } from "./furnish-house.ts";
import { distanceFrom } from "./garden.ts";
import { STOREY_HEIGHT } from "./level.ts";
import { groundsOf, levelOf, walk } from "./walk-house.ts";

type Feet = [x: number, z: number];

const house = sampleHouse();
const { basement, main, upstairs } = levelsOf(house);
const grounds = groundsOf(house, furnishHouse(house));

function walkBy(start: Feet, height: number, ...stops: Feet[]): Point {
  let at: Point = { ...inFeet(...start), y: height };
  for (const stop of stops) {
    const goal = inFeet(...stop);
    at = walk(at, { x: goal.x - at.x, z: goal.z - at.z }, grounds);
  }
  return at;
}

function gap(at: Point): number {
  return distanceFrom(grounds.home, at);
}

describe("walking through a house", () => {
  it("climbs from the hall to the landing, and comes back down", () => {
    const up = walkBy([19.7, 26], 0, [15.8, 26], [15.8, 9]);

    expect(up.y).toBe(STOREY_HEIGHT);
    expect(walkBy([15.8, 9], STOREY_HEIGHT, [15.8, 26], [19.7, 26]).y).toBe(0);
  });

  it("isn't stopped by stairs to a loft nobody drew, read into the same stairwell", () => {
    const misread = upstairs.plan.stairs.map((stair) => ({ storey: 1, stair: { ...stair, way: "up" as const } }));
    const withLoft = sampleHouse((plan, storey) => ({
      ...plan,
      stairs: [...plan.stairs, ...misread.filter((one) => one.storey === storey).map(({ stair }) => stair)],
    }));
    const start = { ...inFeet(15.8, 26), y: 0 };

    expect(walk(start, { x: 0, z: inFeet(0, 9).z - start.z }, groundsOf(withLoft, [])).y).toBe(STOREY_HEIGHT);
  });

  it("climbs where a wall was read straight across the stairs", () => {
    const [start, end] = [inFeet(14, 20), inFeet(17.6, 20)];
    const across = { ...itemAt(main.plan.walls, 8), start, end, length: end.x - start.x, openings: [] };
    const misread = sampleHouse((plan) => ({ ...plan, walls: [...plan.walls, across] }));
    const from = { ...inFeet(15.8, 26), y: 0 };

    expect(walk(from, { x: 0, z: inFeet(0, 9).z - from.z }, groundsOf(misread, [])).y).toBe(STOREY_HEIGHT);
  });

  it("goes down to the basement and out of its back door to the garden", () => {
    const down = walkBy([15.8, 8], 0, [15.8, 25]);

    expect(down.y).toBe(-STOREY_HEIGHT);

    const outside = walkBy([3, 6.5], -STOREY_HEIGHT, [-17, 6.5]);

    expect(outside.y).toBe(0);
    expect(outside.x).toBeCloseTo(inFeet(-17, 0).x);
  });

  it("steps out of every basement door along its whole width, whatever is beside it", () => {
    const home = homeWithBasementDoors();
    const ways = waysOut(itemAt(home.levels, 0));
    const ends = ways.map(({ from, way }) => spanOf(from, walk(from, way, groundsOf(home, []))));

    expect(ends).toHaveLength(15);
    expect(ends.filter((reached) => reached < 1.19)).toStrictEqual([]);
  });

  it("stops in the garden 15 m from the home, and lets everyone walk back, even from farther out", () => {
    const ways = Array.from({ length: 24 }, (_, turn) => ({ x: Math.cos(turn), z: Math.sin(turn) }));
    const trips = ways.flatMap((way) =>
      [14, 50].map((start) => {
        const from = { x: way.x * start, y: 0, z: way.z * start };
        const edge = walk(from, { x: way.x * 60, z: way.z * 60 }, grounds);
        return { from, edge, back: walk(edge, { x: -edge.x, z: -edge.z }, grounds) };
      }),
    );

    expect(trips.filter(({ from, edge }) => Math.abs(gap(edge) - Math.max(gap(from), 15)) > 0.1)).toStrictEqual([]);
    expect(trips.filter(({ back }) => gap(back) > 5)).toStrictEqual([]);
  });

  it.each([
    ["the stairwell upstairs", [20, 16], STOREY_HEIGHT, [15.8, 16]],
    ["a window well in the garden", [7, -8], 0, [7, 2]],
    ["the basement steps from the side", [-9, 0], 0, [-9, 6.5]],
  ] as [string, Feet, number, Feet][])("never falls into %s", (_, start, height, goal) => {
    const at = walkBy(start, height, goal);

    expect(at.y).toBe(height);
    expect(Math.hypot(at.x - inFeet(...goal).x, at.z - inFeet(...goal).z)).toBeGreaterThan(0.3);
  });

  it("stays on its floor when only that floor is allowed, and still stops at walls", () => {
    const foot = { ...inFeet(15.8, 26), y: 0 };
    const top = inFeet(15.8, 9);
    const hall = { ...inFeet(20, 24), y: 0 };
    const garage = inFeet(46, 24);

    const onStairs = walk(foot, { x: 0, z: top.z - foot.z }, grounds, main);
    const inHall = walk(hall, { x: garage.x - hall.x, z: 0 }, grounds, main);

    expect(levelOf(house, onStairs.y, main)).toBe(main);
    expect(onStairs.y).toBeGreaterThan(1);
    expect(inHall.x).toBeLessThan(inFeet(22, 24).x);
  });

  it("walks over a rug, but not through a sofa in the same place", () => {
    const from = { ...inFeet(20, 24), y: 0 };
    const reached = ["rug", "sofa"].map((category) => {
      const look = { category, color: null };
      const size = { width: 1, depth: 1, height: 0.8 };
      const piece = {
        ...size,
        type: "product",
        productId: "a",
        title: category,
        look,
        at: inFeet(20, 20),
        angle: 0,
        bottom: 0,
      } as const;
      return walk(from, { x: 0, z: inFeet(0, 20).z - from.z }, groundsOf(house, [[], [piece], []]), main).z;
    });

    expect(reached[0]).toBeCloseTo(inFeet(0, 20).z);
    expect(reached[1]).toBeGreaterThan(inFeet(0, 20).z + 0.5);
  });

  it("walks below a high wall cabinet, but not through one at head height", () => {
    const from = { ...inFeet(20, 24), y: 0 };
    const reached = [1.85, 1.37].map((bottom) => {
      const place = { at: inFeet(20, 20), angle: 0, bottom, width: 0.6, depth: 0.3, height: 0.3 };
      const upper = { ...place, type: "cabinet", cabinet: "wall", hinge: "left", style: FIRST_STYLE } as const;
      return walk(from, { x: 0, z: inFeet(0, 18).z - from.z }, groundsOf(house, [[], [upper], []]), main).z;
    });

    expect(reached[0]).toBeCloseTo(inFeet(0, 18).z);
    expect(reached[1]).toBeGreaterThan(inFeet(0, 20).z);
  });

  it("steps into a glass shower through its entrance, but not through its fixed glass", () => {
    const place = { type: "fitted-shower", at: inFeet(20, 20), angle: 0, bottom: 0 } as const;
    const shower = { ...FIRST_SHOWER, ...FIRST_SHOWER.size, ...place };
    const reached = [0.4, -0.4].map((aside) => {
      const from = { x: shower.at.x + aside, y: 0, z: inFeet(0, 24).z };
      return walk(from, { x: 0, z: shower.at.z - from.z }, groundsOf(house, [[], [shower], []]), main).z;
    });

    expect(reached[0]).toBeCloseTo(shower.at.z);
    expect(reached[1]).toBeGreaterThan(shower.at.z + shower.depth / 2);
  });

  it("can't walk through the side of a flight of stairs", () => {
    const at = walkBy([18.6, 21.5], 0, [15.8, 21.5]);

    expect(at.y).toBe(0);
  });

  it("counts as the next floor from about halfway up, and holds on to it for a while", () => {
    expect(levelOf(house, 1.3, main)).toBe(main);
    expect(levelOf(house, 1.8, main)).toBe(upstairs);
    expect(levelOf(house, 1.3, upstairs)).toBe(upstairs);
    expect(levelOf(house, 1, upstairs)).toBe(main);
    expect(levelOf(house, -2, main)).toBe(basement);
  });
});
