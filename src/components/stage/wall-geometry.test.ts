import { describe, expect, it } from "vitest";

import type { Wall } from "../../lib/plan/model.ts";
import { WALL_HEIGHT, solidWall } from "../../lib/plan/walls.ts";
import { solidWalls } from "./wall-geometry.ts";

const uncut = (walls: Wall[]) => walls.map((wall) => solidWall(wall, []));

describe("solidWalls", () => {
  it("turns an angled wall the right way", () => {
    const wall: Wall = {
      start: { x: 0, z: 0 },
      end: { x: 3, z: 4 },
      length: 5,
      thickness: 0.2,
      exterior: false,
      extendStart: 0,
      extendEnd: 0,
      openings: [],
    };
    const corners = solidWalls(uncut([wall])).getAttribute("position");

    expect(corners.count).toBe(24);

    for (let corner = 0; corner < corners.count; corner++) {
      const along = (corners.getX(corner) * 3 + corners.getZ(corner) * 4) / 5;
      const across = (corners.getX(corner) * 4 - corners.getZ(corner) * 3) / 5;
      const height = corners.getY(corner);

      expect(Math.min(Math.abs(along), Math.abs(along - 5))).toBeCloseTo(0, 5);
      expect(Math.abs(across)).toBeCloseTo(0.1, 5);
      expect(Math.min(Math.abs(height), Math.abs(height - WALL_HEIGHT))).toBeCloseTo(0, 5);
    }
  });
});
