import { describe, expect, it } from "vitest";

import { arrangement, bookcase, manyPlants, sofa } from "../../../test/arrangements.ts";
import { samplePlan } from "../../sample.ts";
import { buildPlan } from "../build.ts";
import type { Spot } from "../geometry.ts";
import { FURNITURE } from "./catalog.ts";
import { piecesInHome } from "./pieces-in-home.ts";

const plan = buildPlan(samplePlan);

function distancesToWalls({ x, z }: Spot): number[] {
  return plan.walls.map(({ start, end, length }) => {
    const across = (x - start.x) * (end.z - start.z) - (z - start.z) * (end.x - start.x);
    return Math.round((Math.abs(across) / length) * 1000) / 1000;
  });
}

describe("the furniture in a home", () => {
  it("comes from the arrangement when there is one, at its own sizes", () => {
    const [first, second] = piecesInHome(arrangement);

    expect(first).toStrictEqual({ type: "sofa", at: sofa.at, angle: sofa.angle, bottom: 0, ...FURNITURE.sofa });
    expect(second).toStrictEqual({
      type: "product",
      productId: "burrow:bookshelf",
      title: "Triple bookshelf",
      at: bookcase.at,
      angle: bookcase.angle,
      bottom: 0,
      width: 2.31,
      depth: 0.42,
      height: 1.97,
    });
  });

  it("stays away when someone has taken all of it out", () => {
    expect(piecesInHome(manyPlants(0))).toStrictEqual([]);
  });

  it("stands where it was saved, measured from every wall", () => {
    expect(piecesInHome(arrangement).map(({ at }) => distancesToWalls(at))).toStrictEqual([
      [7.867, 9.296, 0.667, 2.896, 4.21, 1.371, 3.81, 5.429, 3.81],
      [5.517, 0.396, 3.017, 11.796, 1.86, 7.529, 5.09, 3.079, 5.09],
      [0.467, 11.696, 8.067, 0.496, 3.19, 3.771, 6.21, 1.971, 6.21],
    ]);
  });
});
