import sharp from "sharp";

import { collectBytes } from "../collect-bytes.ts";

export type LoadPicture = (url: string, signal: AbortSignal) => Promise<Buffer>;

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;
const MAX_SIDE = 1600;
const TIMEOUT_MS = 60_000;

export async function loadPicture(url: string, signal: AbortSignal): Promise<Buffer> {
  const timed = AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]);
  const response = await fetch(url, { redirect: "error", signal: timed });
  if (!response.ok || response.body === null) {
    throw new Error(`The product's picture answered with ${response.status}.`);
  }
  const bytes = await collectBytes(response.body, MAX_BYTES);
  if (bytes === null) {
    throw new Error("The product's picture is too big.");
  }
  return sharp(bytes, { limitInputPixels: MAX_PIXELS })
    .rotate()
    .flatten({ background: "#ffffff" })
    .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();
}
