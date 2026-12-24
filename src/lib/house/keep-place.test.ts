import { describe, expect, it } from "vitest";

import { inFeet, levelsOf, sampleHouse } from "../../test/sample-house.ts";
import type { Spot } from "../plan/geometry.ts";
import { carryPlace } from "./carry-place.ts";
import { furnishHouse } from "./furnish-house.ts";
import { buildHouse } from "./house.ts";
import { stayOrStepAside } from "./stay-or-step-aside.ts";
import { groundsOf, walk } from "./walk-house.ts";

const house = sampleHouse();
const { main, upstairs } = levelsOf(house);

describe("keeping a place", () => {
  it("leaves someone exactly where a wall, a corner or furniture stopped them", () => {
    const grounds = groundsOf(house, furnishHouse(house));
    const drags: Spot[] = Array.from({ length: 48 }, (_, turn) => ({ x: Math.cos(turn) * 6, z: Math.sin(turn) * 6 }));
    const stops = [inFeet(20, 24), inFeet(30, 24), inFeet(24, 4)].flatMap((from) =>
      drags.map((drag) => walk({ ...from, y: 0 }, drag, grounds, main)),
    );

    expect(stops.filter((at) => stayOrStepAside(grounds, main, at) !== at)).toStrictEqual([]);
  });

  it("finds the same floor again after the basement is gone, and nothing on a floor that went", () => {
    const withoutBasement = buildHouse([main, upstairs]);
    const place = { x: 1, y: upstairs.base, z: 2, floor: 2 };

    expect(carryPlace(place, house, withoutBasement)).toStrictEqual({ ...place, floor: 1 });
    expect(carryPlace({ ...place, floor: 0 }, house, withoutBasement)).toBeNull();
  });
});
