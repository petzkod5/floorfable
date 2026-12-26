import { describe, expect, it } from "vitest";

import { arrangement, bookcase, manyPlants, sofa } from "../../../test/arrangements.ts";
import { samplePlan } from "../../sample.ts";
import { buildPlan } from "../build.ts";
import type { Spot } from "../geometry.ts";
import { step } from "../walk.ts";
import { FURNITURE } from "./catalog.ts";
import { furnish } from "./furnish.ts";
import { piecesInHome } from "./pieces-in-home.ts";
import { furnitureBarriers } from "./solid.ts";

const plan = buildPlan(samplePlan);

function distancesToWalls({ x, z }: Spot): number[] {
  return plan.walls.map(({ start, end, length }) => {
    const across = (x - start.x) * (end.z - start.z) - (z - start.z) * (end.x - start.x);
    return Math.round((Math.abs(across) / length) * 1000) / 1000;
  });
}

describe("the furniture in a home", () => {
  it("follows the rules while nobody has changed it", () => {
    expect(piecesInHome(plan, null)).toStrictEqual(furnish(plan));
  });

  it("comes from the arrangement when there is one, at its own sizes", () => {
    const [first, second] = piecesInHome(plan, arrangement);

    expect(first).toStrictEqual({ type: "sofa", at: sofa.at, angle: sofa.angle, ...FURNITURE.sofa });
    expect(second).toStrictEqual({
      type: "product",
      productId: "burrow:bookshelf",
      title: "Triple bookshelf",
      at: bookcase.at,
      angle: bookcase.angle,
      width: 2.31,
      depth: 0.42,
      height: 1.97,
    });
  });

  it("stays away when someone has taken all of it out", () => {
    expect(piecesInHome(plan, manyPlants(0))).toStrictEqual([]);
  });

  it("stops someone who walks into a saved piece", () => {
    const barriers = furnitureBarriers(piecesInHome(plan, arrangement));
    const inFront = { x: bookcase.at.x - 0.6, z: bookcase.at.z };
    const reached = step(inFront, { x: 0.5, z: 0 }, barriers);

    expect(reached.x).toBeLessThan(bookcase.at.x - 0.42 / 2);
    expect(step(inFront, { x: 0.5, z: 0 }, []).x).toBeCloseTo(inFront.x + 0.5);
  });

  it("stands where it was saved, measured from every wall", () => {
    expect(piecesInHome(plan, arrangement).map(({ at }) => distancesToWalls(at))).toStrictEqual([
      [7.867, 9.296, 0.667, 2.896, 4.21, 1.371, 3.81, 5.429, 3.81],
      [5.517, 0.396, 3.017, 11.796, 1.86, 7.529, 5.09, 3.079, 5.09],
      [0.467, 11.696, 8.067, 0.496, 3.19, 3.771, 6.21, 1.971, 6.21],
    ]);
  });
});
