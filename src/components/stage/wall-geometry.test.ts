import { describe, expect, it } from "vitest";

import { buildPlan } from "../../lib/plan/build.ts";
import type { Wall } from "../../lib/plan/model.ts";
import { WALL_HEIGHT, solidWall } from "../../lib/plan/walls.ts";
import { samplePlan } from "../../lib/sample.ts";
import { solidWalls } from "./wall-geometry.ts";

const uncut = (walls: Wall[]) => walls.map((wall) => solidWall(wall, []));

describe("solidWalls", () => {
  const { walls, width, depth } = buildPlan(samplePlan);
  const shape = solidWalls(uncut(walls));

  it("stands the walls on the floor, centred on the origin", () => {
    shape.computeBoundingBox();
    const outer = Math.max(...walls.map(({ thickness }) => thickness));
    const [x, z] = [(width + outer) / 2, (depth + outer) / 2];

    expect(shape.boundingBox?.max.x).toBeCloseTo(x, 2);
    expect(shape.boundingBox?.max.z).toBeCloseTo(z, 2);
    expect(shape.boundingBox?.min.x).toBeCloseTo(-x, 2);
    expect(shape.boundingBox?.min.z).toBeCloseTo(-z, 2);
    expect(shape.boundingBox?.min.y).toBeCloseTo(0, 5);
    expect(shape.boundingBox?.max.y).toBeCloseTo(WALL_HEIGHT, 5);
  });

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

      expect(Math.min(Math.abs(along), Math.abs(along - 5))).toBeCloseTo(0, 5);
      expect(Math.abs(across)).toBeCloseTo(0.1, 5);
    }
  });
});
