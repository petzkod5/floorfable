import type { BufferGeometry } from "three";

import { itemAt } from "../../../lib/item-at.ts";
import { OVEN_WIDTH, ovenRows } from "../../../lib/plan/furniture/built-ins.ts";
import type { OvenRow } from "../../../lib/plan/furniture/built-ins.ts";
import { microwaveLayers } from "../appliances/microwave-shape.ts";
import { ovenIn } from "../appliances/ovens.ts";
import { DISPLAY_GLOW, GAP, GLASS, surfacesOf } from "../appliances/surfaces.ts";
import { box } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import type { Layer } from "../products/product-model.ts";
import { DOOR, surface } from "./surfaces.ts";
import type { Cabinet } from "./surfaces.ts";

const PLATE = 0.003;
const MICROWAVE_DEPTH = 0.06;
const DISPLAY = { width: 0.13, height: 0.024 };

export function ovenLayers({ size, style, ovens, finish = "stainless" }: Cabinet): Layer[] {
  if (!ovens) {
    return [];
  }
  const face = size.depth / 2;
  const rows = ovenRows(ovens);
  const { front, handle } = surfacesOf(finish);
  const rowsOf = (part: OvenRow["part"]): OvenRow[] => rows.filter((row) => row.part === part);
  const built = rowsOf("oven").map((row) => ovenIn({ x: 0, width: OVEN_WIDTH }, row, { face, thickness: DOOR }));
  const controls = rowsOf("controls");
  return [
    { ...surface(style.color), parts: stilesBeside(rows, size.width, face) },
    { ...front, grain: "x", parts: built.flatMap(({ fronts }) => fronts) },
    { ...GLASS, parts: [...built.flatMap(({ windows }) => windows), ...controls.map((row) => panelIn(row, face))] },
    { ...DISPLAY_GLOW, parts: controls.map((row) => displayIn(row, face)) },
    { ...handle, parts: built.flatMap(({ handles }) => handles) },
    ...rowsOf("microwave").flatMap((row) => microwaveIn(row, face, finish)),
  ];
}

function stilesBeside(rows: OvenRow[], width: number, face: number): BufferGeometry[] {
  const [{ from }, { to }] = [itemAt(rows, 0), itemAt(rows, -1)];
  const wide = (width - OVEN_WIDTH) / 2;
  return onBothSides((side) => [box([wide, to - from, DOOR], [(side * (width - wide)) / 2, from, face - DOOR / 2])]);
}

function panelIn({ from, to }: OvenRow, face: number): BufferGeometry {
  const deep = DOOR - PLATE;
  return box([OVEN_WIDTH - GAP, to - from - GAP, deep], [0, from + GAP / 2, face - PLATE - deep / 2]);
}

function displayIn({ from, to }: OvenRow, face: number): BufferGeometry {
  const { width, height } = DISPLAY;
  return box([width, height, PLATE], [0, (from + to - height) / 2, face - PLATE / 2]);
}

function microwaveIn({ from, to }: OvenRow, face: number, finish: NonNullable<Cabinet["finish"]>): Layer[] {
  const { body, grips } = microwaveLayers({ width: OVEN_WIDTH, height: to - from, depth: MICROWAVE_DEPTH, finish });
  return [...body, ...grips].map((layer) => ({
    ...layer,
    parts: layer.parts.map((part) => part.translate(0, from, face - MICROWAVE_DEPTH / 2)),
  }));
}
