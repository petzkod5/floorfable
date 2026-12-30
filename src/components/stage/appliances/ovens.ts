import type { BufferGeometry } from "three";

import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { box } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import { handleBar } from "./grips.ts";
import { GAP } from "./surfaces.ts";

type Row = { from: number; to: number };
type Door = { face: number; thickness: number };
type Ovens = Record<"fronts" | "windows" | "handles", BufferGeometry[]>;
type Stretch = { x: number; width: number };

const TWO_OVENS_FROM = inches(42);
const LARGE_OVEN_SHARE = 0.62;
const DRAWER = 0.17;
const FRAME = { side: 0.075, top: 0.12, bottom: 0.075 };
const WINDOW_BEHIND = 0.003;
const HANDLE = { belowTop: 0.05, fromSide: 0.03 };

export function ovensOf({ width, from, to }: Row & { width: number }, door: Door): Ovens {
  const built = stretchesOf(width).map((stretch) => ovenIn(stretch, { from: from + DRAWER, to }, door));
  const drawer = plate({ x: 0, width }, { from, to: from + DRAWER }, door);
  return {
    fronts: [drawer, ...built.flatMap(({ fronts }) => fronts)],
    windows: built.flatMap(({ windows }) => windows),
    handles: built.flatMap(({ handles }) => handles),
  };
}

export function countOvens(width: number): number {
  return stretchesOf(width).length;
}

function stretchesOf(width: number): Stretch[] {
  if (width < TWO_OVENS_FROM) {
    return [{ x: 0, width }];
  }
  const large = width * LARGE_OVEN_SHARE;
  const small = width - large;
  return [
    { x: (large - width) / 2, width: large },
    { x: (width - small) / 2, width: small },
  ];
}

function plate({ x, width }: Stretch, { from, to }: Row, { face, thickness }: Door): BufferGeometry {
  return box([width - GAP, to - from - GAP, thickness], [x, from + GAP / 2, face - thickness / 2]);
}

export function ovenIn({ x, width }: Stretch, { from, to }: Row, { face, thickness }: Door): Ovens {
  const [wide, low, high] = [width - GAP, from + GAP / 2, to - GAP / 2];
  const middle = face - thickness / 2;
  const inside = wide - FRAME.side * 2;
  const [glassFrom, glassTo] = [low + FRAME.bottom, high - FRAME.top];
  const stiles = onBothSides((side) => [
    box([FRAME.side, high - low, thickness], [x + (side * (wide - FRAME.side)) / 2, low, middle]),
  ]);
  const rails = [
    box([inside, FRAME.bottom, thickness], [x, low, middle]),
    box([inside, FRAME.top, thickness], [x, glassTo, middle]),
  ];
  const deep = thickness - WINDOW_BEHIND;
  return {
    fronts: [...stiles, ...rails],
    windows: [box([inside, glassTo - glassFrom, deep], [x, glassFrom, face - WINDOW_BEHIND - deep / 2])],
    handles: handleBar({ x, y: high - HANDLE.belowTop, length: wide - HANDLE.fromSide * 2, isLevel: true }, face),
  };
}
