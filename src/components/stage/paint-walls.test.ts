import { Color, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { itemAt } from "../../lib/item-at.ts";
import { PAINT_COLORS } from "../../lib/paint-colors.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import type { PaintTarget } from "../../lib/plan/paint/coats.ts";
import { planPaintwork } from "../../lib/plan/paint/paintwork.ts";
import type { BlockSides } from "../../lib/plan/paint/paintwork.ts";
import { samplePlan } from "../../lib/sample.ts";
import { paintWalls, targetAt } from "./paint-walls.ts";
import { FOAM, HIGHLIGHT } from "./stage-colors.ts";
import { solidWalls } from "./wall-geometry.ts";

const NAVY = "#24385e";
const EYE_HEIGHT = 0.5;
const DOWN = new Vector3(0, -1, 0);

function inBoxOrder({ start, end, top, bottom, right, left }: BlockSides) {
  return [end, start, top, bottom, right, left];
}

function layOut() {
  const paintwork = planPaintwork(buildPlan(samplePlan));
  const solid = solidWalls(paintwork.walls);
  const colors = solid.getAttribute("color");
  const cornersOfTriangles = [...(solid.getIndex()?.array ?? [])];
  const colorOfTriangle = (triangle: number) => {
    const corner = itemAt(cornersOfTriangles, triangle * 3);
    return new Color(colors.getX(corner), colors.getY(corner), colors.getZ(corner)).getHexString();
  };
  const isSeenAs = (surface: PaintTarget) =>
    Array.from({ length: cornersOfTriangles.length / 3 }, (_, triangle) => triangle)
      .filter((triangle) => paintwork.sides.flatMap(inBoxOrder)[Math.floor(triangle / 2)] === surface)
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
    paintWalls(solid, paintwork, [], { at: surface.at, color: NAVY, strength: 0.5 });
    const [seen] = isSeenAs(surface);

    expect(seen).not.toBe(FOAM);
    expect(seen).not.toBe(NAVY);
  });

  it("highlights a wall while there's no paint to show, whatever its color", () => {
    const { paintwork, solid, isSeenAs } = layOut();
    const surface = itemAt(paintwork.surfaces, 0);
    for (const { color } of [{ color: FOAM }, ...PAINT_COLORS]) {
      paintWalls(solid, paintwork, [{ ...surface.at, color }], { at: surface.at, color: HIGHLIGHT, strength: 0.5 });

      expect(new Set(isSeenAs(surface))).not.toContain(color);
    }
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
        return ray
          .intersectObject(mesh)
          .map(({ faceIndex, point }) => targetAt(paintwork, Number(faceIndex), point))[0];
      });

      expect(hits).toContain(surface);
    }
  });

  it("finds the side of a wall someone points at from above", () => {
    const { paintwork, solid } = layOut();
    const mesh = new Mesh(solid, new MeshBasicMaterial());
    for (const { at, stretches } of paintwork.surfaces) {
      const { wall, side } = itemAt(stretches, 0);
      const inward = new Vector3(wall.end.z - wall.start.z, 0, wall.start.x - wall.end.x).setLength(side * 0.02);
      const ray = new Raycaster(new Vector3(at.x, 5, at.z).add(inward), DOWN);
      const hit = itemAt(ray.intersectObject(mesh), 0);

      expect(targetAt(paintwork, Number(hit.faceIndex), hit.point)?.at).toStrictEqual(at);
    }
  });
});
