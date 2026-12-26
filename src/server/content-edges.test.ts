import { describe, expect, it } from "vitest";

import { findContentEdges } from "./content-edges.ts";
import type { Layer } from "./content-edges.ts";

const width = 90;
const height = 70;

function drawSpecks(share: number): Layer {
  const random = seededRandom(share * 1000);
  const shades = Uint8Array.from({ length: width * height }, (_, index) => {
    const fromMiddle = Math.abs(Math.floor(index / width) - height / 2);
    return random() < share && fromMiddle < 20 ? Math.floor(random() * 256) : 240 + Math.floor(random() * 15);
  });
  return { shades, width, height, background: shades[0] ?? 0 };
}

function seededRandom(seed: number): () => number {
  let state = Math.ceil(seed);
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

describe("findContentEdges", () => {
  it("finds the same edges with sharp once it runs out of looks", async () => {
    const layer = drawSpecks(0.25);
    const edges = await findContentEdges(layer);

    expect(edges?.top).toBeGreaterThan(10);
    await expect(findContentEdges(layer, 0)).resolves.toStrictEqual(edges);
  });
});
