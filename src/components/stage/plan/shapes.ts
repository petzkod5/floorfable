import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Slab } from "../../../lib/plan/roof.ts";

export function pointsOf(spots: Spot[]): string {
  return spots.map(({ x, z }) => `${x},${z}`).join(" ");
}

export function transformOf({ at, angle }: Place): string {
  return `translate(${at.x} ${at.z}) rotate(${(-angle * 180) / Math.PI})`;
}

export function pathAround(outlines: Spot[][]): string {
  return outlines.map((corners) => `M${corners.map(({ x, z }) => `${x} ${z}`).join("L")}Z`).join("");
}

export function cornersOfSlab({ x, z, width, depth }: Slab): Spot[] {
  return [
    { x, z },
    { x: x + width, z },
    { x: x + width, z: z + depth },
    { x, z: z + depth },
  ];
}
