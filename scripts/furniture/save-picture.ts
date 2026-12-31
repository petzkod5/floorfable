import sharp from "sharp";

import { PICTURE_SIZE } from "../../src/lib/plan/furniture/picture-of.ts";
import type { Canvas } from "./fill-triangle.ts";

const QUALITY = 88;

export async function savePicture({ width, height, color }: Canvas): Promise<Buffer> {
  return sharp(color, { raw: { width, height, channels: 4 } })
    .resize(PICTURE_SIZE.width, PICTURE_SIZE.height)
    .webp({ quality: QUALITY })
    .toBuffer();
}
