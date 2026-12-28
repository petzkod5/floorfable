import type { BufferGeometry } from "three";

import { depthOfNeighbors, isCorner } from "../../../lib/plan/furniture/cabinets.ts";
import type { Countertop } from "../../../lib/plan/furniture/cabinets.ts";
import { COUNTERTOP } from "../../../lib/plan/furniture/countertops.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import type { Cabinet } from "./surfaces.ts";

type Slabs = { alongRow: BufferGeometry; aroundCorner: BufferGeometry[] };

export function countertopLayers({ type, size }: Cabinet, { material, color }: Countertop): Layer[] {
  const { alongRow, aroundCorner } = isCorner(type) ? cornerSlabs({ type, size }) : straightSlab(size);
  return [
    { color, finish: material, grain: "x", parts: [alongRow] },
    { color, finish: material, grain: "z", parts: aroundCorner },
  ];
}

function straightSlab({ width, height, depth }: Cabinet["size"]): Slabs {
  const { thickness, overhang } = COUNTERTOP;
  return { alongRow: box([width, thickness, depth + overhang], [0, height, overhang / 2]), aroundCorner: [] };
}

function cornerSlabs({ type, size: { width, height } }: Pick<Cabinet, "type" | "size">): Slabs {
  const { thickness, overhang } = COUNTERTOP;
  const deep = depthOfNeighbors(type) + overhang;
  const middle = (deep - width) / 2;
  return {
    alongRow: box([width, thickness, deep], [0, height, middle]),
    aroundCorner: [box([deep, thickness, width - deep], [middle, height, deep / 2])],
  };
}
