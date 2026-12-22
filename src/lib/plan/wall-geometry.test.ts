import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { samplePlan } from "../sample.ts";
import { buildPlan, wallPieces, WALL_HEIGHT } from "./build.ts";
import { solidWalls } from "./wall-geometry.ts";

describe("solidWalls", () => {
  const { walls, width, depth } = buildPlan(samplePlan);
  const shape = solidWalls(walls);
  const position = shape.getAttribute("position");
  const normal = shape.getAttribute("normal");
  const color = shape.getAttribute("color");

  it("joins every solid block, and no glass, into one shape drawn in one go", () => {
    const blocks = walls.flatMap(wallPieces).filter((p) => p.material === "wall");
    expect(position.count).toBe(blocks.length * 24);
    expect(shape.groups).toHaveLength(0);
  });

  it("stands the walls where the plan puts them", () => {
    shape.computeBoundingBox();
    const size = shape.boundingBox!.getSize(new THREE.Vector3());
    const outer = Math.max(...walls.map((w) => w.thickness));
    expect(size.x).toBeCloseTo(width + outer, 2);
    expect(size.y).toBeCloseTo(WALL_HEIGHT, 5);
    expect(size.z).toBeCloseTo(depth + outer, 2);
  });

  it("darkens only the cut tops", () => {
    const dark = new THREE.Color("#12302a").r;
    for (let i = 0; i < position.count; i++) {
      const isCutTop = normal.getY(i) > 0.9 && Math.abs(position.getY(i) - WALL_HEIGHT) < 1e-5;
      expect(Math.abs(color.getX(i) - dark) < 1e-6).toBe(isCutTop);
    }
  });
});
