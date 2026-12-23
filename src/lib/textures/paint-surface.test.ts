import { describe, expect, it } from "vitest";

import { itemAt } from "../item-at.ts";
import { FLOOR_TILES, OAK_BOARDS, PAVERS, SURFACE_NAMES } from "../materials.ts";
import type { SurfaceName } from "../materials.ts";
import { paintSurface, SURFACE_PIXELS } from "./paint-surface.ts";
import type { SurfacePictures } from "./paint-surface.ts";

const painted = new Map(SURFACE_NAMES.map((name) => [name, paintSurface(name, SURFACE_PIXELS)]));

function picturesOf(name: SurfaceName): SurfacePictures {
  const pictures = painted.get(name);
  if (!pictures) {
    throw new Error(`There is no picture of ${name}.`);
  }
  return pictures;
}

function greens(name: SurfaceName): number[] {
  return [...picturesOf(name).color].filter((_, index) => index % 4 === 1);
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function highest(values: number[]): number {
  let most = -Infinity;
  for (const value of values) {
    most = Math.max(most, value);
  }
  return most;
}

function spread(values: number[]): number {
  const middle = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - middle) ** 2)));
}

function rowOf(name: SurfaceName, row: number): number[] {
  return greens(name).slice(row * SURFACE_PIXELS, (row + 1) * SURFACE_PIXELS);
}

function meanStep(one: number[], other: number[]): number {
  return mean(one.map((value, index) => Math.abs(value - itemAt(other, index))));
}

describe("paintSurface", () => {
  it.each(SURFACE_NAMES)("varies the colour of %s, without bleaching or blackening it", (name) => {
    const values = greens(name);

    expect(spread(values)).toBeGreaterThan(1);
    expect(highest(values)).toBeLessThan(255);
    expect(-highest(values.map((value) => -value))).toBeGreaterThan(20);
  });

  it.each(SURFACE_NAMES)("gives %s bumps that face outwards and lean no way overall", (name) => {
    const { normal } = picturesOf(name);
    const facing = [0, 1, 2].map((channel) => [...normal].filter((_, index) => index % 4 === channel));

    expect(mean(itemAt(facing, 0))).toBeCloseTo(127.5, -0.5);
    expect(mean(itemAt(facing, 1))).toBeCloseTo(127.5, -0.5);
    expect(itemAt(facing, 2).every((value) => value > 127)).toBe(true);
    expect(spread(itemAt(facing, 0))).toBeGreaterThan(0.5);
  });

  it.each(["concrete", "plaster"] as const)("lets %s repeat without a seam", (name) => {
    const acrossSeam = meanStep(rowOf(name, SURFACE_PIXELS - 1), rowOf(name, 0));
    const elsewhere = mean([100, 300, 500, 700].map((row) => meanStep(rowOf(name, row), rowOf(name, row + 1))));

    expect(acrossSeam).toBeLessThan(elsewhere * 1.5);
  });

  it.each([
    { name: "oak", rows: OAK_BOARDS.rows },
    { name: "tile", rows: FLOOR_TILES.rows },
    { name: "paving", rows: PAVERS.rows },
  ] as const)("puts a dark joint wherever the shader may swap pieces of $name", ({ name, rows }) => {
    const middle = mean(greens(name));

    for (let piece = 0; piece < rows; piece++) {
      expect(mean(rowOf(name, Math.floor((piece * SURFACE_PIXELS) / rows)))).toBeLessThan(middle - 5);
    }
  });

  it("grains oak along its boards", () => {
    const values = greens("oak");
    const along = mean(values.slice(1).map((value, index) => Math.abs(value - itemAt(values, index))));
    const across = mean(values.slice(SURFACE_PIXELS).map((value, index) => Math.abs(value - itemAt(values, index))));

    expect(across).toBeGreaterThan(along * 2);
  });

  it("paints the same picture every time", () => {
    expect(paintSurface("tile", 64)).toStrictEqual(paintSurface("tile", 64));
  });
});
