import { describe, expect, it } from "vitest";

import { itemAt } from "../item-at.ts";
import type { Point } from "../plan/path.ts";
import type { Face } from "./faces.ts";
import { flatRoof, gableRoof, hipRoof, leanToRoof, mergeRoofs } from "./roof-shapes.ts";

const area = { bounds: { left: -5, right: 5, top: -3, bottom: 3 }, eave: 3, slope: 0.5 };

function facing(face: Face): Point {
  const [first, second, third] = [itemAt(face, 0), itemAt(face, 1), itemAt(face, 2)];
  const [across, up] = [second, third].map(({ x, y, z }) => ({ x: x - first.x, y: y - first.y, z: z - first.z }));
  if (!across || !up) {
    throw new Error("A face has at least three corners.");
  }
  return {
    x: across.y * up.z - across.z * up.y,
    y: across.z * up.x - across.x * up.z,
    z: across.x * up.y - across.y * up.x,
  };
}

function facesOutwards(face: Face): boolean {
  const { x, z } = itemAt(face, 0);
  const toward = facing(face);
  return toward.x * x + toward.z * z > 0;
}

describe("roof shapes", () => {
  it("turn their slopes to the sky and the walls at their ends away from the house", () => {
    const { shingles, walls } = mergeRoofs([
      flatRoof(area),
      hipRoof(area),
      ...(["x", "z"] as const).map((ridge) => gableRoof(area, ridge)),
      ...(["x", "z"] as const).flatMap((axis) => [1, -1].map((way) => leanToRoof(area, { axis, way }))),
    ]);

    expect([shingles.length, walls.length]).toStrictEqual([13, 12]);
    expect(shingles.filter((face) => facing(face).y <= 0)).toStrictEqual([]);
    expect(walls.filter((face) => !facesOutwards(face))).toStrictEqual([]);
  });
});
