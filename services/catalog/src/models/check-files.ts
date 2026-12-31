import sharp from "sharp";
import { z } from "zod";

import { sniffImage } from "../images/sniff-image.ts";
import { BadDraftError } from "./bad-draft-error.ts";

export type DraftFiles = { shape: Buffer; texture: Buffer };

const MAX_TEXTURE_PX = 1024;
const HEADER_BYTES = 20;
const GLTF_VERSION = 2;
const sceneSchema = z.object({
  asset: z.object({ version: z.string().startsWith("2.") }),
  meshes: z.array(z.unknown()).min(1),
  images: z.array(z.unknown()).max(0).optional(),
  buffers: z.array(z.object({ uri: z.undefined().optional() })).length(1),
});

export async function checkFiles({ shape, texture }: DraftFiles): Promise<void> {
  if (!sceneSchema.safeParse(readScene(shape)).success) {
    throw new BadDraftError(
      "The shape must be a glTF 2.0 binary with a mesh, and without pictures or links to other files.",
    );
  }
  if (!(await isSmallWebp(texture))) {
    throw new BadDraftError(`The texture must be a WebP of at most ${MAX_TEXTURE_PX} pixels a side.`);
  }
}

function readScene(shape: Buffer): unknown {
  if (shape.length < HEADER_BYTES || shape.toString("latin1", 0, 4) !== "glTF") {
    return null;
  }
  const end = HEADER_BYTES + shape.readUInt32LE(12);
  const isWhole = shape.readUInt32LE(4) === GLTF_VERSION && shape.readUInt32LE(8) === shape.length;
  if (!isWhole || end > shape.length || shape.toString("latin1", 16, HEADER_BYTES) !== "JSON") {
    return null;
  }
  try {
    return JSON.parse(shape.toString("utf8", HEADER_BYTES, end));
  } catch {
    return null;
  }
}

async function isSmallWebp(texture: Buffer): Promise<boolean> {
  if (sniffImage(texture) !== "image/webp") {
    return false;
  }
  try {
    const { info } = await sharp(texture, { limitInputPixels: MAX_TEXTURE_PX ** 2 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    return Math.max(info.width, info.height) <= MAX_TEXTURE_PX;
  } catch {
    return false;
  }
}
