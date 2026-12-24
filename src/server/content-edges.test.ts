import sharp from "sharp";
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

async function trimWithSharp({ data, channels }: Pixels) {
  const { info } = await sharp(data, { raw: { width, height, channels } })
    .trim({ threshold: THRESHOLD })
    .toBuffer({ resolveWithObject: true });
  const left = Math.abs(info.trimOffsetLeft ?? 0);
  const top = Math.abs(info.trimOffsetTop ?? 0);
  return { left, top, right: left + info.width - 1, bottom: top + info.height - 1 };
}

describe("findContentEdges", () => {
  it.each([
    [1, 0.2],
    [1, 0.3],
    [3, 0.2],
    [3, 0.3],
  ] as const)("cuts %i channels with %d specks exactly where sharp would", async (channels, share) => {
    const pixels = drawSpecks(channels, share);

    const edges = findContentEdges(pixels, THRESHOLD);

    expect(edges).toStrictEqual(await trimWithSharp(pixels));
    expect(edges?.top).toBeGreaterThan(10);
  });

  it("finds nothing on a blank page", () => {
    const pixels = { data: new Uint8Array(width * height).fill(255), width, height, channels: 1 } as const;

    expect(findContentEdges(pixels, THRESHOLD)).toBeNull();
  });
});
