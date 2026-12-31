import { describe, expect, it } from "vitest";

import { itemAt } from "../item-at.ts";
import { samplePlan } from "../sample.ts";
import { buildPlan } from "./build.ts";
import { CABINETS, FIRST_CABINET, FIRST_VANITY_CABINET, inches, refit, sizeFor } from "./furniture/cabinets.ts";
import type { Cabinet } from "./furniture/cabinets.ts";
import type { ShownPiece } from "./furniture/catalog.ts";
import { newCabinetPiece } from "./furniture/new-piece.ts";
import { toShownPiece } from "./furniture/pieces-in-home.ts";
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

  it("hangs one over each basin of a double vanity, but not where a wall or medicine cabinet hangs", () => {
    const wall = { ...itemAt(plan.walls, 0), openings: [] };
    const middle = wall.length / 2;
    const against = (cabinet: Cabinet, along: number) => {
      const { x, z } = pointOnWall(wall, along);
      const at = { x, z: z + (wall.thickness + cabinet.size.depth) / 2 };
      return toShownPiece({ ...newCabinetPiece(cabinet), at });
    };
    const size = { ...FIRST_VANITY_CABINET.size, width: inches(60) };
    const vanity = against({ ...FIRST_VANITY_CABINET, size }, middle);
    const narrow = sizeFor("wall", { width: inches(12), height: inches(30), depth: inches(12) });
    const above = against(refit(FIRST_CABINET, "wall", narrow), middle - inches(18));
    const mirrored = refit(FIRST_CABINET, "medicine", CABINETS.medicine.usual);
    const offCenter = against(mirrored, middle + inches(10));
    const beside = against(mirrored, middle + inches(42));
    const placesOver = (pieces: ShownPiece[]) =>
      mirrorsOver({ ...plan, walls: [wall] }, pieces).map(({ at }) => Math.round((at.x - vanity.at.x) * 1000));

    expect(placesOver([vanity])).toStrictEqual([-457, 457]);
    expect(placesOver([vanity, above])).toStrictEqual([457]);
    expect(placesOver([vanity, offCenter])).toStrictEqual([-457]);
    expect(placesOver([vanity, beside])).toStrictEqual([-457, 457]);
  });
});
