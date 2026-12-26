import sharp from "sharp";
import type { Sharp } from "sharp";

import type { Pixel } from "../lib/plan/schema.ts";
import { findContent } from "./find-content.ts";
import { openPicture, TooManyPixelsError } from "./open-picture.ts";
import type { OpenedPicture, Size } from "./open-picture.ts";
import { waitForTurn } from "./picture-line.ts";
import { turnUpright } from "./turned.ts";
import type { Area } from "./turned.ts";

type Source = { bytes: () => Promise<Uint8Array> };
type Options = { maxTiles?: number | undefined; signal?: AbortSignal | undefined };

export type PictureForClaude = Size & { data: Uint8Array; type: "image/png" | "image/jpeg" };
export type PreparedImage = PictureForClaude & { full: Size; offset: Pixel };

const MAX_EDGE = 2576;
const MAX_TILES = 4784;
const TILE = 28;
export const MAX_PREPARED_BYTES = 4_000_000;
const JPEG_QUALITY = 88;
const MAX_MEGAPIXELS = 50;
const LOADED_AT_ONCE = 4;
const THUMBNAIL_EDGE = 192;

export class UnreadableImageError extends Error {
  override name = "UnreadableImageError";
}

export function fitForClaude(full: Size, maxTiles = MAX_TILES): Size {
  if (fitsLimits(full, maxTiles)) {
    return full;
  }
  let fittingEdge = 1;
  let oversizedEdge = Math.max(full.width, full.height);
  while (fittingEdge + 1 < oversizedEdge) {
    const edge = Math.floor((fittingEdge + oversizedEdge) / 2);
    if (fitsLimits(shrinkTo(full, edge), maxTiles)) {
      fittingEdge = edge;
    } else {
      oversizedEdge = edge;
    }
  }
  return shrinkTo(full, fittingEdge);
}

function fitsLimits({ width, height }: Size, maxTiles: number): boolean {
  const across = Math.ceil(width / TILE);
  const down = Math.ceil(height / TILE);
  return Math.max(across, down) * TILE <= MAX_EDGE && across * down <= maxTiles;
}

function shrinkTo({ width, height }: Size, longestEdge: number): Size {
  const ratio = longestEdge / Math.max(width, height);
  return { width: Math.max(1, Math.floor(width * ratio)), height: Math.max(1, Math.floor(height * ratio)) };
}

export async function prepareImage(picture: Source, { maxTiles, signal }: Options = {}): Promise<PreparedImage> {
  return waitForTurn({ line: "loading pictures", places: LOADED_AT_ONCE, signal }, async () => {
    const bytes = await picture.bytes();
    return waitForTurn({ line: "preparing pictures", signal }, async () => prepareBytes(bytes, { maxTiles, signal }));
  });
}

export async function drawThumbnail({ data }: PictureForClaude): Promise<Buffer> {
  const size = { width: THUMBNAIL_EDGE, height: THUMBNAIL_EDGE, fit: "inside", withoutEnlargement: true } as const;
  return sharp(data).resize(size).webp().toBuffer();
}

async function prepareBytes(bytes: Uint8Array, { maxTiles, signal }: Options): Promise<PreparedImage> {
  try {
    const opened = await openPicture(bytes, MAX_MEGAPIXELS);
    return await cropAndShrink(opened, await findContent(opened, signal), maxTiles);
  } catch (error) {
    if (error instanceof TooManyPixelsError || signal?.aborted === true) {
      throw error;
    }
    throw new UnreadableImageError("That file couldn't be opened. Use a JPG, PNG, WebP or GIF picture.", {
      cause: error,
    });
  }
}

async function cropAndShrink(picture: OpenedPicture, crop: Area, maxTiles?: number): Promise<PreparedImage> {
  const page = turnUpright({ left: 0, top: 0, width: picture.width, height: picture.height }, picture);
  const { left, top, width, height } = turnUpright(crop, picture);
  const size = fitForClaude({ width, height }, maxTiles);
  const zoom = size.width / width;
  return {
    ...(await encode(await shrinkWhileUnpacking(picture, crop, size))),
    ...size,
    full: { width: Math.round(page.width * zoom), height: Math.round(page.height * zoom) },
    offset: { x: Math.round(left * zoom), y: Math.round(top * zoom) },
  };
}

async function shrinkWhileUnpacking({ source }: OpenedPicture, crop: Area, size: Size): Promise<Sharp> {
  const { data, info } = await source
    .clone()
    .extract(crop)
    .resize({ ...size, fit: "fill" })
    .autoOrient()
    .flatten({ background: "#ffffff" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return sharp(data, { raw: info });
}

async function encode(image: Sharp): Promise<Pick<PictureForClaude, "data" | "type">> {
  const png = await image.clone().png().toBuffer();
  if (png.length <= MAX_PREPARED_BYTES) {
    return { data: png, type: "image/png" };
  }
  return { data: await image.clone().jpeg({ quality: JPEG_QUALITY }).toBuffer(), type: "image/jpeg" };
}
