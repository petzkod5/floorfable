import { describe, expect, it } from "vitest";

import { createCloud, createNoise, weave } from "./noise.ts";
import type { Noise } from "./noise.ts";

const straight = createNoise({ columns: 5, rows: 9, seed: 1 });
const cloud = createCloud({ columns: 3, rows: 4, seed: 2 }, { octaves: 4, fade: 0.6 });
const spots = Array.from({ length: 400 }, (_, index) => ({ x: (index * 0.618) % 1, y: (index * 0.414) % 1 }));

const samples = (noise: Noise) => spots.map(({ x, y }) => noise(x, y));

describe("noise", () => {
  it.each([
    { kind: "plain", noise: straight },
    { kind: "layered", noise: cloud },
    { kind: "woven", noise: weave(straight, cloud) },
  ])("repeats without a seam when it's $kind", ({ noise }) => {
    const widestJump = Math.max(
      ...spots.flatMap(({ x, y }) => [
        Math.abs(noise(x + 1, y) - noise(x, y)),
        Math.abs(noise(x, y - 1) - noise(x, y)),
        Math.abs(noise(0.999999, y) - noise(0, y)),
      ]),
    );

    expect(widestJump).toBeLessThan(0.001);
  });

  it("varies, but stays between -1 and 1", () => {
    const values = samples(straight);

    expect(Math.min(...values)).toBeGreaterThan(-1);
    expect(Math.max(...values)).toBeLessThan(1);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.8);
  });

  it("is the same for the same seed and different for another", () => {
    expect(samples(createNoise({ columns: 5, rows: 9, seed: 1 }))).toStrictEqual(samples(straight));
    expect(samples(createNoise({ columns: 5, rows: 9, seed: 2 }))).not.toStrictEqual(samples(straight));
  });
});
