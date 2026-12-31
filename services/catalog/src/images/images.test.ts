import sharp from "sharp";
import { expect, it } from "vitest";

import { CUPBOARD, drawPhoto, FLOOR, makePicture, PRODUCT } from "../../test/support/picture.ts";
import { judgeBackdrop } from "./backdrop.ts";
import { convertImage } from "./convert-image.ts";
import { sniffImage } from "./sniff-image.ts";

it("makes a full picture and a thumbnail, both WebP", async () => {
  const converted = await convertImage(await makePicture("#336699", 3000, 2000));
  expect(converted).toMatchObject({ widthPx: 1600, heightPx: 1067 });
  expect(sniffImage(converted.full)).toBe("image/webp");
  expect(await sharp(converted.thumbnail).metadata()).toMatchObject({ width: 400, format: "webp" });
});

it("refuses what isn't a picture, whatever it is called", async () => {
  const jpeg = await makePicture();
  const drawing = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
  await expect(convertImage(drawing)).rejects.toThrow(/isn't a JPEG/u);
  await expect(convertImage(jpeg.subarray(0, 200))).rejects.toThrow(/couldn't be read/u);
  await expect(convertImage(await makePicture("#fff", 50, 50))).rejects.toThrow(/only 50 x 50/u);
  await expect(convertImage(await makePicture("#fff", 9000, 9000))).rejects.toThrow(/couldn't be read/u);
});

it.each([
  ["plain", [PRODUCT]],
  ["empty-room", [FLOOR, PRODUCT]],
  ["other", [FLOOR, CUPBOARD, PRODUCT]],
  ["other", ['<rect x="400" y="180" width="240" height="180" fill="#884422"/>']],
  ["other", []],
])("calls the backdrop %s", async (backdrop, things) => {
  expect(await judgeBackdrop(await drawPhoto(...things))).toBe(backdrop);
});
