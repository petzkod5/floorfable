import sharp from "sharp";
import type { Sharp } from "sharp";

import type { Pixel } from "../lib/plan/schema.ts";
import { findContentEdges } from "./content-edges.ts";
import type { Pixels } from "./content-edges.ts";

type Size = { width: number; height: number };
type Crop = Size & { left: number; top: number };

export type PreparedImage = Size & {
  data: string;
  mediaType: "image/png" | "image/jpeg";
  full: Size;
  offset: Pixel;
};

const MAX_EDGE = 2576;
const MAX_TILES = 4784;
const TILE = 28;
const MAX_PNG_BYTES = 4_000_000;
const MAX_INPUT_PIXELS = 100_000_000;
const JPEG_QUALITY = 88;
const TRIM_THRESHOLD = 20;
const SMALLEST_CONTENT = 50;
const SMALLEST_SIDE = 3;
const SUPPORTED_FORMATS = new Set(["jpeg", "png", "webp", "gif"]);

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

export async function prepareImage(bytes: Uint8Array, maxTiles?: number): Promise<PreparedImage> {
  try {
    const pixels = await decodeUpright(bytes);
    const crop = await findContent(pixels);
    const size = fitForClaude({ width: crop.width, height: crop.height }, maxTiles);
    const zoom = size.width / crop.width;
    const image = toSharp(pixels).extract(crop).resize({ width: size.width, height: size.height, fit: "fill" });
    return {
      ...(await encode(image)),
      ...size,
      full: { width: Math.round(pixels.width * zoom), height: Math.round(pixels.height * zoom) },
      offset: { x: Math.round(crop.left * zoom), y: Math.round(crop.top * zoom) },
    };
  } catch (error) {
    throw new UnreadableImageError("That file couldn't be opened. Use a JPG, PNG, WebP or GIF picture.", {
      cause: error,
    });
  }
}

async function decodeUpright(bytes: Uint8Array): Promise<Pixels> {
  const source = sharp(bytes, { limitInputPixels: MAX_INPUT_PIXELS });
  const { format } = await source.metadata();
  if (!SUPPORTED_FORMATS.has(format)) {
    throw new TypeError(`Pictures in the ${format} format aren't supported.`);
  }
  const { data, info } = await source
    .autoOrient()
    .flatten({ background: "#ffffff" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  if (Math.min(width, height) < SMALLEST_SIDE) {
    throw new RangeError("That picture is too small to hold a plan.");
  }
  return { data, width, height, channels };
}

function toSharp({ data, width, height, channels }: Pixels): Sharp {
  return sharp(data, { raw: { width, height, channels } });
}

async function encode(image: Sharp): Promise<Pick<PreparedImage, "data" | "mediaType">> {
  const png = await image.clone().png().toBuffer();
  if (png.length <= MAX_PNG_BYTES) {
    return { data: png.toString("base64"), mediaType: "image/png" };
  }
  const jpeg = await image.clone().jpeg({ quality: JPEG_QUALITY }).toBuffer();
  return { data: jpeg.toString("base64"), mediaType: "image/jpeg" };
}

async function findContent(pixels: Pixels): Promise<Crop> {
  const { width, height } = pixels;
  const edges = await findContentEdges(pixels, TRIM_THRESHOLD);
  if (edges.right - edges.left + 1 < SMALLEST_CONTENT || edges.bottom - edges.top + 1 < SMALLEST_CONTENT) {
    return { left: 0, top: 0, width, height };
  }
  const longestEdge = Math.max(edges.right - edges.left, edges.bottom - edges.top) + 1;
  const margin = Math.round(longestEdge * 0.01) + 4;
  const left = Math.max(0, edges.left - margin);
  const top = Math.max(0, edges.top - margin);
  return {
    left,
    top,
    width: Math.min(width, edges.right + 1 + margin) - left,
    height: Math.min(height, edges.bottom + 1 + margin) - top,
  };
}
