import { describe, expect, it } from "vitest";

import { samplePlan } from "../sample.ts";
import { buildPlan } from "./build.ts";
import type { Spot } from "./geometry.ts";
import { findBarriers, step } from "./walk.ts";

const METERS_PER_FOOT = 0.3048;

const plan = buildPlan(samplePlan);
const barriers = findBarriers(plan);

const at = (x: number, y: number): Spot => ({ x: (x - 20) * METERS_PER_FOOT, z: (y - 14) * METERS_PER_FOOT });

describe("walking", () => {
  it("stops at walls and windows, even on one very slow frame", () => {
    expect(step(at(4, 6), { x: -5, z: 0 }, barriers).x).toBeGreaterThan(at(0, 0).x);
    expect(step(at(12, 6), { x: 5, z: 0 }, barriers).x).toBeLessThan(at(14, 0).x);
  });

  it("goes through doorways", () => {
    expect(step(at(16, 10), { x: -2, z: 0 }, barriers).x).toBeLessThan(at(13, 0).x);
    expect(step(at(4.5, 26), { x: 0, z: 2 }, barriers).z).toBeGreaterThan(at(0, 29).z);
  });

  it("slides along a wall instead of sticking to it", () => {
    const from = at(4, 14);
    const moved = step(from, { x: 1, z: -2 }, barriers);

    expect(moved.x - from.x).toBeCloseTo(1, 1);
    expect(moved.z).toBeGreaterThan(at(0, 12).z);
  });
});
