import { describe, expect, it } from "vitest";

import { keepLosslessPixels } from "./lossless-webp.ts";

const WITH_PROFILE = "VP8X\u{2}\0\0\0abICCP\u{3}\0\0\0rgb\0";

function toWebp(chunks: string): Blob {
  return new Blob([`RIFF${String.fromCodePoint(chunks.length + 4)}\0\0\0WEBP${chunks}`], { type: "image/webp" });
}

describe("lossless WebP", () => {
  it("drops the colour profile, which shifts colours on the server and so pays for a reading twice", async () => {
    const pixels = "VP8L\u{5}\0\0\0pixel\0";

    const kept = await keepLosslessPixels(toWebp(WITH_PROFILE + pixels));

    await expect(kept?.text()).resolves.toBe(await toWebp(pixels).text());
  });

  it("refuses pixels that lost detail", async () => {
    await expect(keepLosslessPixels(toWebp(`${WITH_PROFILE}VP8 \u{4}\0\0\0lost`))).resolves.toBeNull();
  });
});
