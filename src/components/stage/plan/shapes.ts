import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import { isRug } from "../../../lib/plan/furniture/catalog.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Slab } from "../../../lib/plan/roof.ts";

const PARTS = "[data-grab], [data-climb], [data-piece]";

export function partUnder({ target }: Event): DOMStringMap {
  const part = target instanceof Element ? target.closest<HTMLElement | SVGElement>(PARTS) : null;
  return part?.dataset ?? {};
}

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

export function rugsFirst(pieces: ShownPiece[]): ShownPiece[] {
  return pieces.toSorted((first, second) => Number(isRug(second)) - Number(isRug(first)));
}
