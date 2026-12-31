import { describe, expect, it } from "vitest";

import { FIRST_SKY, SPOTS } from "./chart.ts";
import type { Chart, Surface, Triple } from "./chart.ts";
import { dotIn, DOTS_PER_SPOT } from "./lamp-sheet.ts";
import { LightSolver } from "./light-solver.ts";
import { spotsOf } from "./smooth.ts";

type Home = ConstructorParameters<typeof LightSolver>[0];
type Day = Parameters<LightSolver["light"]>[0];
type Sheet = { from: Triple; across: Triple; up: Triple; facing: Triple };

const WALL = 0.1;
const SIZE = 3;

function room(left: number): Sheet[] {
  const wide: Triple = [SIZE, 0, 0];
  const high: Triple = [0, SIZE, 0];
  const deep: Triple = [0, 0, SIZE];
  return [
    { from: [left, 0, 0], across: wide, up: deep, facing: [0, 1, 0] },
    { from: [left, SIZE, 0], across: wide, up: deep, facing: [0, -1, 0] },
    { from: [left, 0, 0], across: wide, up: high, facing: [0, 0, 1] },
    { from: [left, 0, 0], across: deep, up: high, facing: [1, 0, 0] },
    { from: [left + SIZE, 0, 0], across: deep, up: high, facing: [-1, 0, 0] },
    { from: [left, 0, SIZE], across: wide, up: high, facing: [0, 0, -1] },
  ];
}

function box([x, y, z]: Triple, [width, height, depth]: Triple): Sheet[] {
  const wide: Triple = [width, 0, 0];
  const high: Triple = [0, height, 0];
  const deep: Triple = [0, 0, depth];
  return [
    { from: [x, y + height, z], across: wide, up: deep, facing: [0, 1, 0] },
    { from: [x, y, z], across: wide, up: high, facing: [0, 0, -1] },
    { from: [x, y, z + depth], across: wide, up: high, facing: [0, 0, 1] },
    { from: [x, y, z], across: deep, up: high, facing: [-1, 0, 0] },
    { from: [x + width, y, z], across: deep, up: high, facing: [1, 0, 0] },
  ];
}

function cornersOf({ from, across, up }: Sheet): number[] {
  const corner = (sideways: number, upwards: number): number[] =>
    from.map((start, axis) => start + (across[axis] ?? 0) * sideways + (up[axis] ?? 0) * upwards);
  return [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 0), corner(1, 1), corner(0, 1)].flat();
}

function dotsIn({ columns, rows }: Chart): [number, number][] {
  const wide = columns * DOTS_PER_SPOT;
  return Array.from({ length: wide * rows * DOTS_PER_SPOT }, (_, index) => [index % wide, Math.floor(index / wide)]);
}

function brightestIn(chart: Chart, light: Float32Array, lamps: Uint16Array): number {
  const spots = spotsOf(chart).map((spot) => light[spot * 4] ?? 0);
  const dots = dotsIn(chart).map(([column, row]) => lamps[dotIn(chart, column, row)] ?? 0);
  return Math.max(...spots) + Math.max(...dots);
}

function homeOf(sheets: Sheet[]): Home {
  return {
    corners: new Float32Array(sheets.flatMap((sheet) => cornersOf(sheet))),
    surfaceOf: new Uint16Array(sheets.flatMap((_, index) => [index, index])),
    surfaces: sheets.map(({ facing }): Surface => ({
      facing,
      spacing: 0.5,
      reach: Infinity,
      isSolid: true,
      blocksLight: true,
      isAlwaysLit: facing[1] < 0,
    })),
    lamps: [{ at: [SIZE / 2, 2, 1], radius: 0.2, strength: 1 }],
    parts: 1,
  };
}

function dayOn({ length }: Sheet[]): Day {
  return {
    sky: new Float32Array((SPOTS - FIRST_SKY) * 3).fill(1),
    sun: { toward: [0, 0.6, 0.8], color: [3, 3, 3] },
    lamps: [1, 1, 1],
    colors: new Float32Array(length * 3).fill(0.8),
    glows: new Float32Array(length * 3),
  };
}

describe("LightSolver", () => {
  const bright = room(0).slice(0, -1);
  const sheets = [...bright, ...room(SIZE + WALL)];

  it("keeps daylight and lamps out of a sealed room next to a bright one", () => {
    const solver = new LightSolver(homeOf(sheets));
    solver.trace(0);
    const light = solver.light(dayOn(sheets));

    const brightest = solver.traced.charts
      .filter((chart) => chart !== null)
      .map((chart) => brightestIn(chart, light, solver.traced.lampSheet));

    expect(brightest).toHaveLength(sheets.length);
    expect(Math.min(...brightest.slice(0, bright.length))).toBeGreaterThan(0.1);
    expect(Math.max(...brightest.slice(bright.length))).toBe(0);
  });

  it("lights a home it knows exactly as when it was traced", () => {
    const solver = new LightSolver(homeOf(sheets));
    solver.trace(0);

    const again = new LightSolver({ ...homeOf(sheets), traced: structuredClone(solver.traced) });

    expect(again.light(dayOn(sheets))).toStrictEqual(solver.light(dayOn(sheets)));
    expect(again.traced).toStrictEqual(solver.traced);
  });

  it("lights a home after an edit exactly as if it was traced from nothing", () => {
    const lamp = { at: [5.8, 2, 2.8] satisfies Triple, radius: 0.2, strength: 1 };
    const lampBeforeWallEnd = { ...lamp, at: [4.8, 1.3, 0.4] satisfies Triple };
    const wallEnd = [...box([4.1, 0, 2.5], [0.12, 2.5, 0.5]), ...box([4.05, 0.3, 2.4], [0.22, 0.5, 0.1])];
    const smallPiece = box([3.96, 0.35, 2.36], [0.08, 0.16, 0.11]);
    const { parts, ...home } = homeOf([...box([0.1, 0, 1], [1, 2.9, 1]), ...sheets, ...wallEnd]);
    const shape = { ...home, lamps: [...home.lamps, lampBeforeWallEnd, lamp] };
    const before = new LightSolver({ ...shape, parts });
    before.trace(0);
    const lamps = [...shape.lamps, lamp];
    const edited = { ...homeOf([...sheets, ...wallEnd, ...box([1, 0, 1], [1, 0.7, 1]), ...smallPiece]), lamps };

    const again = new LightSolver({ ...edited, before: structuredClone({ shape, traced: before.traced }) });
    again.trace(0);
    const fromNothing = new LightSolver(edited);
    fromNothing.trace(0);

    expect(again.traced).toStrictEqual(fromNothing.traced);
  });
});
