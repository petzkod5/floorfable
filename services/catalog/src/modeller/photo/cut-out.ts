import sharp from "sharp";

import { MARGIN } from "./view.ts";
import type { View } from "./view.ts";

type Mask = { data: Buffer; width: number; height: number };
type Box = { left: number; top: number; width: number; height: number };

const MAX_PIXELS = 40_000_000;
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
const OPAQUE_ENOUGH = 128;

export async function cutOut(picture: Buffer, cutout: Buffer, sides: readonly number[]): Promise<View[] | null> {
  const mask = await readMask(picture, cutout);
  const box = findBox(mask);
  if (box === null) {
    return null;
  }
  const { data, width, height } = mask;
  const colours = await sharp(picture, { limitInputPixels: MAX_PIXELS })
    .toColourspace("srgb")
    .removeAlpha()
    .raw()
    .toBuffer();
  const product = await sharp(colours, { raw: { width, height, channels: 3 } })
    .joinChannel(data, { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();
  return Promise.all(sides.map(async (side) => frame(product, box, side)));
}

async function readMask(picture: Buffer, cutout: Buffer): Promise<Mask> {
  const { width, height } = await sharp(picture, { limitInputPixels: MAX_PIXELS }).metadata();
  const data = await sharp(cutout, { limitInputPixels: MAX_PIXELS })
    .removeAlpha()
    .resize(width, height, { fit: "fill" })
    .extractChannel(0)
    .raw()
    .toBuffer();
  return { data, width, height };
}

function findBox({ data, width, height }: Mask): Box | null {
  const columns = Array.from({ length: width }, (_, x) => x);
  const rows = Array.from({ length: height }, (_, y) => y);
  const isFilled = (x: number, y: number): boolean => data.readUInt8(y * width + x) >= OPAQUE_ENOUGH;
  const top = rows.find((y) => columns.some((x) => isFilled(x, y)));
  const bottom = rows.findLast((y) => columns.some((x) => isFilled(x, y)));
  const left = columns.find((x) => rows.some((y) => isFilled(x, y)));
  const right = columns.findLast((x) => rows.some((y) => isFilled(x, y)));
  if (top === undefined || bottom === undefined || left === undefined || right === undefined) {
    return null;
  }
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

async function frame(product: Buffer, box: Box, side: number): Promise<View> {
  const margin = Math.round(side * MARGIN);
  const inner = side - 2 * margin;
  const pixels = await sharp(product)
    .extract(box)
    .resize(inner, inner, { fit: "contain", background: CLEAR })
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: CLEAR })
    .raw()
    .toBuffer();
  return { side, pixels };
}
