import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const NAME = fromRoot("scripts/shared-link/name.svg");
const HOME_SCREEN_ICON = fromRoot("scripts/shared-link/home-screen-icon.svg");
const PHOTO = { width: 1800, height: 630 };
const PART_BEFORE_THE_COMPASS = { left: 30, top: 0, width: 1200, height: 630 };

const [photo] = process.argv.slice(2);

await mkdir(fromRoot("public/icons"), { recursive: true });
await saveIcon(180, "src/app/apple-icon.png");
await saveIcon(192, "public/icons/home-screen-192.png");
await saveIcon(512, "public/icons/home-screen-512.png");
if (photo !== undefined) {
  await saveSharedPicture(photo, "src/app/opengraph-image.jpg");
}

async function saveIcon(size: number, target: string): Promise<void> {
  await sharp(HOME_SCREEN_ICON, { density: 1200 })
    .resize(size)
    .flatten()
    .png({ compressionLevel: 9 })
    .toFile(fromRoot(target));
  console.info(`Wrote ${target}`);
}

async function saveSharedPicture(source: string, target: string): Promise<void> {
  const { width, height } = await sharp(source).metadata();
  if (width !== PHOTO.width || height !== PHOTO.height) {
    throw new Error(`The photo is ${width} by ${height} pixels. It has to be ${PHOTO.width} by ${PHOTO.height}.`);
  }
  const { size } = await sharp(source)
    .extract(PART_BEFORE_THE_COMPASS)
    .composite([{ input: NAME }])
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(fromRoot(target));
  console.info(`Wrote ${target}, ${Math.round(size / 1024)} KB`);
}

function fromRoot(file: string): string {
  return fileURLToPath(new URL(`../${file}`, import.meta.url));
}
