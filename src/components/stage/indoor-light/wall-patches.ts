import type { BufferGeometry } from "three";

import type { Paintwork } from "../../../lib/plan/paint/paintwork.ts";
import { sideAt } from "../paint-walls.ts";
import { dot } from "./chart.ts";
import type { Triple } from "./chart.ts";
import { allTriangles, cornersOf, facingOf, patchOver } from "./patches.ts";
import type { Patch } from "./patches.ts";

const UNPAINTED = "unpainted";
const TOUCHING = 0.01;

export function wallPatches(shape: BufferGeometry, paintwork: Paintwork): Patch[] {
  const keyOf = (triangle: number): string => {
    const { target, side, index, block } = sideAt(paintwork, triangle);
    if (target) {
      return `${target.at.x} ${target.at.z} ${target.at.part} ${planeOf(shape, triangle)} ${block?.part}`;
    }
    return side === "top" || side === "bottom" ? `${index}` : `${UNPAINTED} ${planeOf(shape, triangle)}`;
  };
  return [...Map.groupBy(allTriangles(shape), keyOf)].flatMap(([key, triangles]) => {
    const facing = facingOf(shape, triangles[0] ?? 0);
    const groups = key.startsWith(UNPAINTED) ? stretchesOf(shape, facing, triangles) : [triangles];
    return groups.map((group) => patchOver(facing, group));
  });
}

function planeOf(shape: BufferGeometry, triangle: number): string {
  const facing = facingOf(shape, triangle);
  const [corner] = placesOf(shape, triangle);
  return [...facing, corner ? dot(corner, facing) : 0].map((number) => number.toFixed(1)).join(" ");
}

function stretchesOf(shape: BufferGeometry, facing: Triple, triangles: number[]): number[][] {
  const across: Triple = [facing[2], 0, -facing[0]];
  const spans = triangles.map((triangle) => {
    const places = placesOf(shape, triangle).map((place) => dot(place, across));
    return { triangle, from: Math.min(...places), to: Math.max(...places) };
  });
  const stretches: number[][] = [];
  let reached = -Infinity;
  for (const { triangle, from, to } of spans.toSorted((one, other) => one.from - other.from)) {
    if (from > reached + TOUCHING) {
      stretches.push([]);
    }
    stretches.at(-1)?.push(triangle);
    reached = Math.max(reached, to);
  }
  return stretches;
}

function placesOf(shape: BufferGeometry, triangle: number): Triple[] {
  const position = shape.getAttribute("position");
  return cornersOf(shape, triangle).map((corner) => [
    position.getX(corner),
    position.getY(corner),
    position.getZ(corner),
  ]);
}
