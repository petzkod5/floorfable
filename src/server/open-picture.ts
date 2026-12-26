import sharp from "sharp";
import type { Metadata, Sharp } from "sharp";

export type Size = { width: number; height: number };
export type OpenedPicture = Size & { source: Sharp; pictureType: string; orientation: number };

const PIXELS_PER_MEGAPIXEL = 1_000_000;
const SET_UP = Symbol.for("floorfable.set-up-sharp");
const ACCEPTED = new Map([
  ["jpeg", { pictureType: "image/jpeg", loader: "VipsForeignLoadJpegBuffer" }],
  ["png", { pictureType: "image/png", loader: "VipsForeignLoadPngBuffer" }],
  ["webp", { pictureType: "image/webp", loader: "VipsForeignLoadWebpBuffer" }],
  ["gif", { pictureType: "image/gif", loader: "VipsForeignLoadNsgifBuffer" }],
]);

setUpSharpOnce();

export class TooManyPixelsError extends Error {
  override name = "TooManyPixelsError";
}

function setUpSharpOnce(): void {
  if (Reflect.has(globalThis, SET_UP)) {
    return;
  }
  sharp.cache(false);
  sharp.block({ operation: ["VipsForeignLoad"] });
  sharp.unblock({ operation: Array.from(ACCEPTED.values(), ({ loader }) => loader) });
  Reflect.set(globalThis, SET_UP, true);
}

export async function openPicture(bytes: Uint8Array, maxMegapixels: number): Promise<OpenedPicture> {
  const source = sharp(bytes, { limitInputPixels: false });
  const header = await source.metadata();
  const accepted = ACCEPTED.get(header.format);
  if (!accepted) {
    throw new TypeError(`Pictures in the ${header.format} format aren't supported.`);
  }
  refuseTooMany(header, maxMegapixels);
  const { width, height, orientation = 1 } = header;
  return { source, pictureType: accepted.pictureType, width, height, orientation };
}

function refuseTooMany({ width, height }: Metadata, maxMegapixels: number): void {
  const megapixels = Math.round((width * height) / PIXELS_PER_MEGAPIXEL);
  if (megapixels > maxMegapixels) {
    throw new TooManyPixelsError(
      `That picture has ${megapixels} megapixels, and ${maxMegapixels} is the most. Upload a smaller one.`,
    );
  }
}
