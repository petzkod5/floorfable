import sharp from "sharp";
import type { Sharp } from "sharp";

type OpenedPicture = { source: Sharp; pictureType: string };

const MAX_PIXELS = 100_000_000;
const LIMITED = Symbol.for("floorfable.limited-picture-formats");
const ACCEPTED = new Map([
  ["jpeg", { pictureType: "image/jpeg", loader: "VipsForeignLoadJpegBuffer" }],
  ["png", { pictureType: "image/png", loader: "VipsForeignLoadPngBuffer" }],
  ["webp", { pictureType: "image/webp", loader: "VipsForeignLoadWebpBuffer" }],
  ["gif", { pictureType: "image/gif", loader: "VipsForeignLoadNsgifBuffer" }],
]);

limitFormatsOnce();

function limitFormatsOnce(): void {
  if (Reflect.has(globalThis, LIMITED)) {
    return;
  }
  sharp.block({ operation: ["VipsForeignLoad"] });
  sharp.unblock({ operation: Array.from(ACCEPTED.values(), ({ loader }) => loader) });
  Reflect.set(globalThis, LIMITED, true);
}

export async function openPicture(bytes: Uint8Array): Promise<OpenedPicture> {
  const source = sharp(bytes, { limitInputPixels: MAX_PIXELS });
  const { format } = await source.metadata();
  const accepted = ACCEPTED.get(format);
  if (!accepted) {
    throw new TypeError(`Pictures in the ${format} format aren't supported.`);
  }
  return { source, pictureType: accepted.pictureType };
}
