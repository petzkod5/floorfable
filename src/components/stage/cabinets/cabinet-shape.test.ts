import { Box3, BufferAttribute } from "three";
import { describe, expect, it } from "vitest";

import { OVEN_CHOICES } from "../../../lib/plan/furniture/built-ins.ts";
import type { OvenChoice } from "../../../lib/plan/furniture/built-ins.ts";
import { CABINET_TYPES, FIRST_CABINET, FIRST_STYLE, sizesOf } from "../../../lib/plan/furniture/cabinets.ts";
import type { CabinetStyle, CabinetType } from "../../../lib/plan/furniture/cabinets.ts";
import type { Size } from "../../../lib/plan/furniture/catalog.ts";
import { canHaveCountertop, COUNTERTOP } from "../../../lib/plan/furniture/countertops.ts";
import { newCabinetPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { toShownPiece } from "../../../lib/plan/furniture/pieces-in-home.ts";
import { HANDLE_REACH } from "../appliances/grips.ts";
import { cabinetShape } from "./cabinet-shape.ts";

const MOST_TRIANGLES = 1000;
const MILLIMETER = 0.001;
const PLAIN: CabinetStyle = { ...FIRST_STYLE, handle: "none" };
const ROUNDED = { material: "stone", color: "#e9e6df", edge: "rounded" } as const;
const HEAVIEST: CabinetStyle[] = [
  { ...FIRST_STYLE, door: "raised", handle: "knob", countertop: ROUNDED },
  { ...FIRST_STYLE, door: "raised", handle: "bar", countertop: ROUNDED },
];

type OnSale = { type: CabinetType; size: Size; ovens: OvenChoice };

function shapeOf(cabinet: OnSale, style: CabinetStyle) {
  const shown = toShownPiece(newCabinetPiece({ ...FIRST_CABINET, ...cabinet, style }));
  if (shown.type !== "cabinet") {
    throw new Error("That isn't a cabinet.");
  }
  const position = cabinetShape(shown).getAttribute("position");
  return new BufferAttribute(position.array, 3);
}

function isTrueSize(cabinet: OnSale): boolean {
  const { min, max } = new Box3().setFromBufferAttribute(shapeOf(cabinet, PLAIN));
  const { type, size } = cabinet;
  const { width, height, depth } = size;
  const handles = type === "oven" ? HANDLE_REACH : 0;
  const { thickness, overhang } = canHaveCountertop(type) ? COUNTERTOP : { thickness: 0, overhang: 0 };
  const front = type === "corner-base" ? depth / 2 : depth / 2 + overhang + handles;
  const wanted = [-width / 2, 0, -depth / 2, width / 2, height + thickness, front];
  return [...min.toArray(), ...max.toArray()].every(
    (edge, index) => Math.abs(edge - (wanted[index] ?? Number.NaN)) < MILLIMETER,
  );
}

function isWrong(cabinet: OnSale): boolean {
  const triangles = HEAVIEST.map((style) => shapeOf(cabinet, style).count / 3);
  return !isTrueSize(cabinet) || Math.max(...triangles) >= MOST_TRIANGLES;
}

function cabinetsOnSale(type: CabinetType): OnSale[] {
  const choices = type === "oven" ? OVEN_CHOICES : OVEN_CHOICES.slice(0, 1);
  return sizesOf(type).flatMap((size) => choices.map((ovens) => ({ type, size, ovens })));
}

describe("cabinet models", () => {
  it("have the size of every cabinet on sale, within the triangle limit", () => {
    const cabinets = CABINET_TYPES.flatMap((type) => cabinetsOnSale(type));

    expect(cabinets.length).toBeGreaterThan(0);
    expect(cabinets.filter((cabinet) => isWrong(cabinet))).toStrictEqual([]);
  });
});
