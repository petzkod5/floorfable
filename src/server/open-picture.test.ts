import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { openPicture } from "./open-picture.ts";

const drawing = sharp({ create: { width: 20, height: 20, channels: 3, background: "#f00" } });

describe("openPicture", () => {
  it("opens JPG, PNG, WebP and GIF pictures", async () => {
    const files = await Promise.all([
      drawing.clone().jpeg().toBuffer(),
      drawing.clone().png().toBuffer(),
      drawing.clone().webp().toBuffer(),
      drawing.clone().gif().toBuffer(),
    ]);
    const opened = await Promise.all(files.map(async (file) => openPicture(file, 50)));

    expect(opened.map(({ pictureType }) => pictureType)).toStrictEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ]);
  });

  it("has sharp turn every other format away before working through it", async () => {
    const files = [
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'),
      await drawing.clone().tiff().toBuffer(),
      await drawing.clone().avif().toBuffer(),
    ];

    await Promise.all(
      files.map(async (file) =>
        expect(openPicture(file, 50)).rejects.toThrow("Input buffer contains unsupported image format"),
      ),
    );
  });
});
