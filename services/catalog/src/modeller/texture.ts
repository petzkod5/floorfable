import sharp from "sharp";
import type { Sharp } from "sharp";

import { BrokenModelError } from "./broken-model-error.ts";
import type { Texture } from "./photo/render.ts";

const MAX_SIDE = 1024;
const MAX_INPUT_PIXELS = 4096 ** 2;
const QUALITIES = [88, 75, 60, 40];

export async function readTexture(file: Buffer): Promise<Texture> {
  try {
    const { width, height } = await sharp(file, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    const side = Math.min(MAX_SIDE, Math.max(width, height));
    return await resizeTo(sharp(file, { limitInputPixels: MAX_INPUT_PIXELS }), side);
  } catch (error) {
    throw new BrokenModelError(`The texture can't be read: ${error instanceof Error ? error.message : "unknown"}`);
  }
}

export async function shrinkTexture(texture: Texture, side: number): Promise<Texture> {
  return texture.side <= side ? texture : resizeTo(openRaw(texture), side);
}

export async function writeTexture(texture: Texture, maxBytes: number): Promise<Buffer> {
  const files = await Promise.all(
    QUALITIES.map(async (quality) => openRaw(texture).webp({ quality, effort: 5 }).toBuffer()),
  );
  const fitting = files.find(({ length }) => length <= maxBytes);
  if (!fitting) {
    throw new BrokenModelError("The shape and its texture are over 2 MB together.");
  }
  return fitting;
}

function openRaw({ side, pixels }: Texture): Sharp {
  return sharp(pixels, { raw: { width: side, height: side, channels: 3 } });
}

async function resizeTo(image: Sharp, side: number): Promise<Texture> {
  const pixels = await image.toColourspace("srgb").removeAlpha().resize(side, side, { fit: "fill" }).raw().toBuffer();
  return { side, pixels };
}
