import type { BufferGeometry } from "three";

import type { FinishName } from "../../../lib/finishes.ts";
import type { Axis } from "../lay-texture.ts";

export type Layer = { color: string; finish: FinishName; grain?: Axis; parts: BufferGeometry[] };
export type ProductModel = { recolored?: FinishName; statedHeight?: number; layers: () => Layer[] };

export const METERS_PER_INCH = 0.0254;
export const SIDES = [-1, 1];

export function onBothSides(partsOn: (side: number) => BufferGeometry[]): BufferGeometry[] {
  return SIDES.flatMap((side) => partsOn(side));
}

export function atCorners(
  [x, z]: [number, number],
  partAt: (x: number, z: number) => BufferGeometry,
): BufferGeometry[] {
  return SIDES.flatMap((side) => SIDES.map((end) => partAt(side * x, end * z)));
}
