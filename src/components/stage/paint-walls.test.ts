import { Color, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { itemAt } from "../../lib/item-at.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { planPaintwork } from "../../lib/plan/paint/paintwork.ts";
import type { Surface } from "../../lib/plan/paint/surfaces.ts";
import { samplePlan } from "../../lib/sample.ts";
import { paintWalls, surfaceAt } from "./paint-walls.ts";
import { FOAM } from "./stage-colors.ts";
import { solidWalls } from "./wall-geometry.ts";

const NAVY = "#24385e";
const EYE_HEIGHT = 0.5;

function layOut() {
  const paintwork = planPaintwork(buildPlan(samplePlan));
  const solid = solidWalls(paintwork.walls);
  const colors = solid.getAttribute("color");
  const cornersOfTriangles = [...(solid.getIndex()?.array ?? [])];
  const colorOfTriangle = (triangle: number) => {
    const corner = itemAt(cornersOfTriangles, triangle * 3);
    return new Color(colors.getX(corner), colors.getY(corner), colors.getZ(corner)).getHexString();
  };
  const isSeenAs = (surface: Surface) =>
    Array.from({ length: cornersOfTriangles.length / 3 }, (_, triangle) => triangle)
      .filter((triangle) => surfaceAt(paintwork, triangle) === surface)
      .map((triangle) => `#${colorOfTriangle(triangle)}`);
  return { paintwork, solid, isSeenAs };
}

describe("paintWalls", () => {
  it("paints one surface, and takes the paint off again", () => {
    const { paintwork, solid, isSeenAs } = layOut();
    const surface = itemAt(paintwork.surfaces, 0);
    const others = paintwork.surfaces.slice(1);
    paintWalls(solid, paintwork, [{ ...surface.at, color: NAVY }], null);

    expect(new Set(isSeenAs(surface))).toStrictEqual(new Set([NAVY]));
    expect(new Set(others.flatMap((other) => isSeenAs(other)))).toStrictEqual(new Set([FOAM]));

    paintWalls(solid, paintwork, [], null);

    expect(new Set(isSeenAs(surface))).toStrictEqual(new Set([FOAM]));
  });

  it("previews a color without covering what is there", () => {
    const { paintwork, solid, isSeenAs } = layOut();
    const surface = itemAt(paintwork.surfaces, 0);
    paintWalls(solid, paintwork, [], { surface, color: NAVY });
    const [seen] = isSeenAs(surface);

    expect(seen).not.toBe(FOAM);
    expect(seen).not.toBe(NAVY);
  });

  it("finds the surface someone points at", () => {
    const { paintwork, solid } = layOut();
    const mesh = new Mesh(solid, new MeshBasicMaterial());
    for (const surface of paintwork.surfaces) {
      const { wall, side } = itemAt(surface.stretches, 0);
      const outward = new Vector3(wall.start.z - wall.end.z, 0, wall.end.x - wall.start.x).setLength(side * 0.2);
      const low = new Vector3(surface.at.x, EYE_HEIGHT, surface.at.z);
      const high = low.clone().setY(2.3);
      const hits = [low, high].map((spot) => {
        const ray = new Raycaster(spot.clone().add(outward), outward.clone().negate().normalize());
        return ray.intersectObject(mesh).map(({ faceIndex }) => surfaceAt(paintwork, Number(faceIndex)))[0];
      });

      expect(hits).toContain(surface);
    }
  });
});
