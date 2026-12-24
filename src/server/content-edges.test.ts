import { describe, expect, it } from "vitest";

import { findContentEdges } from "./content-edges.ts";
import type { Pixels } from "./content-edges.ts";

const THRESHOLD = 20;
const width = 90;
const height = 70;

function drawSpecks(channels: 1 | 3, share: number): Pixels {
  const random = seededRandom(channels + share * 1000);
  const data = Uint8Array.from({ length: width * height * channels }, (_, index) => {
    const fromMiddle = Math.abs(Math.floor(index / channels / width) - height / 2);
    return random() < share && fromMiddle < 20 ? Math.floor(random() * 256) : 240 + Math.floor(random() * 15);
  });
  return { data, width, height, channels };
}

function seededRandom(seed: number): () => number {
  let state = Math.ceil(seed);
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

describe("findContentEdges", () => {
  it.each([1, 3] as const)(
    "finds the same edges with sharp once it runs out of looks (%i channels)",
    async (channels) => {
      const pixels = drawSpecks(channels, 0.25);
      const edges = await findContentEdges(pixels, THRESHOLD);

      expect(edges.top).toBeGreaterThan(10);
      await expect(findContentEdges(pixels, THRESHOLD, 0)).resolves.toStrictEqual(edges);
    },
  );
});
