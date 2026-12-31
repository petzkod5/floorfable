import { Box3, BufferAttribute } from "three";
import { describe, expect, it } from "vitest";

import { fitBuiltIns, OVEN_CHOICES } from "../../../lib/plan/furniture/built-ins.ts";
import type { OvenChoice } from "../../../lib/plan/furniture/built-ins.ts";
import { CABINET_TYPES, FIRST_CABINET, FIRST_STYLE, sizesOf } from "../../../lib/plan/furniture/cabinets.ts";
import type { CabinetStyle, CabinetType } from "../../../lib/plan/furniture/cabinets.ts";
import type { Size } from "../../../lib/plan/furniture/catalog.ts";
import { canHaveCountertop, COUNTERTOP } from "../../../lib/plan/furniture/countertops.ts";
import { newCabinetPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { toShownPiece } from "../../../lib/plan/furniture/pieces-in-home.ts";
import { VANITY_FRONTS } from "../../../lib/plan/furniture/vanities.ts";
import type { WantedVanity } from "../../../lib/plan/furniture/vanities.ts";
import { HANDLE_REACH } from "../appliances/grips.ts";
import { cabinetShape } from "./cabinet-shape.ts";

const MOST_TRIANGLES = 1000;
const MOST_BUILT_IN = new Map<CabinetType, number>([
  ["vanity", 1400],
  ["oven", 1000],
]);
const MILLIMETER = 0.001;
const PLAIN: CabinetStyle = { ...FIRST_STYLE, handle: "none" };
const ROUNDED = { material: "stone", color: "#e9e6df", edge: "rounded" } as const;
const HEAVIEST: CabinetStyle[] = [
  { ...FIRST_STYLE, door: "raised", handle: "knob", countertop: ROUNDED },
  { ...FIRST_STYLE, door: "raised", handle: "bar", countertop: ROUNDED },
];

type OnSale = { type: CabinetType; size: Size; ovens?: OvenChoice; vanity?: WantedVanity };

function shapeOf(cabinet: OnSale, style: CabinetStyle) {
  const shown = toShownPiece(newCabinetPiece(fitBuiltIns({ ...FIRST_CABINET, ...cabinet, style })));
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
  const top = height + thickness;
  const taps = type === "vanity" ? max.y - top : 0;
  const wanted = [-width / 2, 0, -depth / 2, width / 2, top + taps, front];
  return (
    taps >= 0 &&
    [...min.toArray(), ...max.toArray()].every(
      (edge, index) => Math.abs(edge - (wanted[index] ?? Number.NaN)) < MILLIMETER,
    )
  );
}

function isWrong(cabinet: OnSale): boolean {
  const triangles = HEAVIEST.map((style) => shapeOf(cabinet, style).count / 3);
  const most = MOST_TRIANGLES + (MOST_BUILT_IN.get(cabinet.type) ?? 0);
  return !isTrueSize(cabinet) || Math.max(...triangles) >= most;
}

function cabinetsOnSale(type: CabinetType): OnSale[] {
  return sizesOf(type).flatMap((size): OnSale[] => {
    if (type === "vanity") {
      return VANITY_FRONTS.map((fronts) => ({ type, size, vanity: { fronts } }));
    }
    return type === "oven" ? OVEN_CHOICES.map((ovens) => ({ type, size, ovens })) : [{ type, size }];
  });
}

describe("cabinet models", () => {
  it("have the size of every cabinet on sale, within the triangle limit", () => {
    const cabinets = CABINET_TYPES.flatMap((type) => cabinetsOnSale(type));

    expect(cabinets.length).toBeGreaterThan(0);
    expect(cabinets.filter((cabinet) => isWrong(cabinet))).toStrictEqual([]);
  });
});
