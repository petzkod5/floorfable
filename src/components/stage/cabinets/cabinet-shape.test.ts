import { Box3, BufferAttribute } from "three";
import { describe, expect, it } from "vitest";

import { CABINET_TYPES, FIRST_STYLE, sizesOf } from "../../../lib/plan/furniture/cabinets.ts";
import type { CabinetStyle, CabinetType } from "../../../lib/plan/furniture/cabinets.ts";
import type { Size } from "../../../lib/plan/furniture/catalog.ts";
import { cabinetShape } from "./cabinet-shape.ts";

const MOST_TRIANGLES = 1000;
const MILLIMETER = 0.001;
const PLAIN: CabinetStyle = { ...FIRST_STYLE, handle: "none" };
const HEAVIEST: CabinetStyle[] = [
  { ...FIRST_STYLE, door: "raised", handle: "knob" },
  { ...FIRST_STYLE, door: "raised", handle: "bar" },
];

function shapeOf(cabinet: CabinetType, size: Size, style: CabinetStyle) {
  const place = { at: { x: 0, z: 0 }, angle: 0, bottom: 0, hinge: "left" as const };
  const position = cabinetShape({ type: "cabinet", cabinet, style, ...place, ...size }).getAttribute("position");
  return new BufferAttribute(position.array, 3);
}

function isTrueSize(cabinet: CabinetType, size: Size): boolean {
  const { min, max } = new Box3().setFromBufferAttribute(shapeOf(cabinet, size, PLAIN));
  const { width, height, depth } = size;
  const wanted = [-width / 2, 0, -depth / 2, width / 2, height, depth / 2];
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
