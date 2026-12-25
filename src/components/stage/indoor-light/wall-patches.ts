import type { BufferGeometry } from "three";

import type { Paintwork } from "../../../lib/plan/paint/paintwork.ts";
import { sideAt } from "../paint-walls.ts";
import { dot } from "./chart.ts";
import type { Triple } from "./chart.ts";
import { allTriangles, cornersOf, facingOf, groupTriangles, patchOver } from "./patches.ts";
import type { Patch } from "./patches.ts";

export function wallPatches(shape: BufferGeometry, paintwork: Paintwork): Patch[] {
  const planeOf = (triangle: number): string => {
    const facing = facingOf(shape, triangle);
    const height = dot(cornerAt(shape, triangle), facing);
    return [...facing, height].map((number) => number.toFixed(1)).join(" ");
  };
  return groupTriangles(
    allTriangles(shape),
    (triangle) => {
      const { target, index } = sideAt(paintwork, triangle);
      return target ? `${target.at.x} ${target.at.z} ${target.at.part} ${planeOf(triangle)}` : `${index}`;
    },
    (triangles) => patchOver(facingOf(shape, triangles[0] ?? 0), triangles),
  );
}

function cornerAt(shape: BufferGeometry, triangle: number): Triple {
  const position = shape.getAttribute("position");
  const corner = cornersOf(shape, triangle)[0] ?? 0;
  return [position.getX(corner), position.getY(corner), position.getZ(corner)];
}
