import { Box3, BufferAttribute } from "three";
import { describe, expect, it } from "vitest";

import { CABINET_TYPES, FIRST_CABINET, FIRST_STYLE, sizesOf } from "../../../lib/plan/furniture/cabinets.ts";
import type { CabinetStyle, CabinetType } from "../../../lib/plan/furniture/cabinets.ts";
import type { Size } from "../../../lib/plan/furniture/catalog.ts";
import { canHaveCountertop, COUNTERTOP } from "../../../lib/plan/furniture/countertops.ts";
import { newCabinetPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { toShownPiece } from "../../../lib/plan/furniture/pieces-in-home.ts";
import { cabinetShape } from "./cabinet-shape.ts";

const MOST_TRIANGLES = 1000;
const MILLIMETER = 0.001;
const PLAIN: CabinetStyle = { ...FIRST_STYLE, handle: "none" };
const ROUNDED = { material: "stone", color: "#e9e6df", edge: "rounded" } as const;
const HEAVIEST: CabinetStyle[] = [
  { ...FIRST_STYLE, door: "raised", handle: "knob", countertop: ROUNDED },
  { ...FIRST_STYLE, door: "raised", handle: "bar", countertop: ROUNDED },
];

function shapeOf(cabinet: CabinetType, size: Size, style: CabinetStyle) {
  const shown = toShownPiece(newCabinetPiece({ ...FIRST_CABINET, type: cabinet, size, style }));
  if (shown.type !== "cabinet") {
    throw new Error("That isn't a cabinet.");
  }
  const position = cabinetShape(shown).getAttribute("position");
  return new BufferAttribute(position.array, 3);
}

function isTrueSize(cabinet: CabinetType, size: Size): boolean {
  const { min, max } = new Box3().setFromBufferAttribute(shapeOf(cabinet, size, PLAIN));
  const { width, height, depth } = size;
  const { thickness, overhang } = canHaveCountertop(cabinet) ? COUNTERTOP : { thickness: 0, overhang: 0 };
  const front = cabinet === "corner-base" ? depth / 2 : depth / 2 + overhang;
  const wanted = [-width / 2, 0, -depth / 2, width / 2, height + thickness, front];
  return [...min.toArray(), ...max.toArray()].every(
    (edge, index) => Math.abs(edge - (wanted[index] ?? Number.NaN)) < MILLIMETER,
  );
}

function isWrong({ type, size }: { type: CabinetType; size: Size }): boolean {
  const triangles = HEAVIEST.map((style) => shapeOf(type, size, style).count / 3);
  return !isTrueSize(type, size) || Math.max(...triangles) >= MOST_TRIANGLES;
}

describe("cabinet models", () => {
  it("have the size of every cabinet on sale, within the triangle limit", () => {
    const cabinets = CABINET_TYPES.flatMap((type) => sizesOf(type).map((size) => ({ type, size })));

    expect(cabinets.length).toBeGreaterThan(0);
    expect(cabinets.filter((cabinet) => isWrong(cabinet))).toStrictEqual([]);
  });
});
