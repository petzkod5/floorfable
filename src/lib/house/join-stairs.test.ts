import { describe, expect, it } from "vitest";

import type { Spot } from "../plan/geometry.ts";
import { joinStairs } from "./join-stairs.ts";
import type { Leg } from "./ramps.ts";

const leg = (...path: [x: number, z: number][]): Leg => ({ path: path.map(([x, z]) => ({ x, z })), width: 1 });
const corners = (legs: Leg[]) => legs.map(({ path }) => path.map(({ x, z }: Spot) => [x, z]));

describe("joinStairs", () => {
  it("joins the halves two plans show of a straight stair", () => {
    expect(corners(joinStairs([leg([0, 4], [0, 2])], [leg([0, 2.2], [0, 0])]))).toStrictEqual([
      [
        [0, 4],
        [0, 0],
      ],
    ]);
  });

  it("finds the landing when each plan shows one side of the turn", () => {
    expect(corners(joinStairs([leg([0, 4], [0, 0.4])], [leg([0.4, 0], [4, 0])]))).toStrictEqual([
      [
        [0, 4],
        [0, 0],
        [4, 0],
      ],
    ]);
  });

  it("turns back at a landing when each plan shows one of two lanes beside each other", () => {
    expect(corners(joinStairs([leg([0, 4], [0, 1])], [leg([1, 0.5], [1, 4])]))).toStrictEqual([
      [
        [0, 4],
        [0, 0.5],
        [1, 0.5],
        [1, 4],
      ],
    ]);
  });

  it("keeps a second way up that meets the first at a landing, and carries it on to the top", () => {
    const joined = joinStairs([leg([0, 5], [0, 2]), leg([4, 2.5], [0, 2.5])], [leg([0, 5], [0, 0])]);

    expect(corners(joined)).toStrictEqual([
      [
        [0, 5],
        [0, 0],
      ],
      [
        [4, 2.5],
        [0, 2.5],
        [0, 0],
      ],
    ]);
  });

  it("carries a stair on past its landing without another one where the plan cuts it off", () => {
    const joined = joinStairs(
      [leg([0, 5], [0, 2.5], [0, 1.2]), leg([4, 2.5], [0, 2.5], [0, 1.2])],
      [leg([4, 2.5], [0, 2.5], [0, 0])],
    );

    expect(corners(joined)).toContainEqual([
      [0, 5],
      [0, 2.5],
      [0, 0],
    ]);
  });

  it("keeps stairs apart that have nothing to do with each other", () => {
    expect(joinStairs([leg([0, 4], [0, 0])], [leg([9, 4], [9, 0])])).toHaveLength(2);
  });
});
