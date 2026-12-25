import { describe, expect, it } from "vitest";

import { itemAt } from "../item-at.ts";
import { samplePlan } from "../sample.ts";
import { buildPlan } from "./build.ts";
import { pose } from "./furniture/poses.ts";
import { mirrorsOver } from "./mirrors.ts";
import { pointOnWall } from "./walls.ts";

const plan = buildPlan(samplePlan);

describe("the mirrors in a home", () => {
  it("hangs a mirror over a washbasin against a wall, but not over a window or in the open", () => {
    const wall = itemAt(plan.walls, 0);
    const window = itemAt(wall.openings, 0);
    const basinAt = (along: number, out: number) => {
      const { x, z } = pointOnWall(wall, along);
      return pose("washbasin", { x, z: z + wall.thickness / 2 + 0.02 + 0.47 / 2 + out }, 0);
    };
    const besideWindow = basinAt(window.from - 0.4, 0);
    const underWindow = basinAt((window.from + window.to) / 2, 0);
    const inTheOpen = basinAt(window.from - 0.4, 1);
    const mirrors = mirrorsOver(plan, [besideWindow, underWindow, inTheOpen]);

    expect(mirrors).toHaveLength(1);
    expect(mirrors[0]?.at.x).toBeCloseTo(besideWindow.at.x);
    expect(mirrors[0]?.at.z).toBeCloseTo(wall.start.z + wall.thickness / 2);
    expect(mirrors[0]?.angle).toBeCloseTo(0);
  });
});
