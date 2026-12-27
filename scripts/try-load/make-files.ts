import { mkdir, readFile, writeFile } from "node:fs/promises";

import sharp from "sharp";

import { itemAt } from "../../src/lib/item-at.ts";
import { CASES } from "../eval/cases.ts";
import { draw } from "../eval/draw.ts";

const FOLDER = ".cache/load";
const DRAWINGS = [...CASES.values()];
const PHOTO = { width: 8064, height: 6048 };
const SHEET = { width: 6900, height: 5100 };
const GRAIN = { type: "gaussian", mean: 128, sigma: 40 } as const;
const PAGE = { width: 1500, height: 1159 };
const DRAWINGS_ON_A_PAGE = 12;
const COLUMNS = 4;
const PAPER_IN_A_ROOM = 0.85;
const LINES_OF_TEXT = 70;
const UPRIGHT = 1;
const ON_ITS_SIDE = 6;

sharp.cache(false);

export async function photoOf(person: number): Promise<Buffer<ArrayBuffer>> {
  return keep(`photo-${person}.jpg`, async () => takePhoto(person));
}

export async function pageOf(person: number, page: number): Promise<Buffer<ArrayBuffer>> {
  return keep(`page-${person}-${page}.jpg`, async () => drawPage(person, page));
}

async function keep(name: string, make: () => Promise<Buffer>): Promise<Buffer<ArrayBuffer>> {
  const place = `${FOLDER}/${name}`;
  try {
    return await readFile(place);
  } catch {
    await mkdir(FOLDER, { recursive: true });
    await writeFile(place, await make());
    return readFile(place);
  }
}

async function takePhoto(person: number): Promise<Buffer> {
  const sheet = await sharp(await drawingFor(person))
    .resize({ ...SHEET, fit: "contain", background: "#fff" })
    .linear(PAPER_IN_A_ROOM)
    .png({ compressionLevel: 1 })
    .toBuffer();
  const desk = { ...PHOTO, channels: 3, background: { r: 120 + person, g: 95, b: 70 } } as const;
  const grain = { create: { ...PHOTO, channels: 3, background: "#808080", noise: GRAIN } } as const;
  return sharp({ create: desk })
    .composite([
      { input: sheet, left: 300 + person * 4, top: 400 + person },
      { input: grain, blend: "overlay" },
    ])
    .withMetadata({ orientation: person % 2 === 0 ? UPRIGHT : ON_ITS_SIDE })
    .jpeg({ quality: 78 })
    .toBuffer();
}

async function drawPage(person: number, page: number): Promise<Buffer> {
  const drawings = await Promise.all(
    Array.from({ length: DRAWINGS_ON_A_PAGE }, async (_, index) => ({
      input: await sharp(await drawingFor(person + page + index))
        .resize({ width: 300, height: 360, fit: "inside" })
        .toBuffer(),
      left: 5 + (index % COLUMNS) * 308 + person,
      top: 20 + Math.floor(index / COLUMNS) * 370 + page,
    })),
  );
  return sharp({ create: { ...PAGE, channels: 3, background: "#fff" } })
    .composite([...drawings, { input: Buffer.from(printNotes(person, page)) }])
    .jpeg({ quality: 92 })
    .toBuffer();
}

async function drawingFor(number: number): Promise<Buffer> {
  return draw(itemAt(DRAWINGS, number % DRAWINGS.length));
}

function printNotes(person: number, page: number): string {
  const lines = Array.from({ length: LINES_OF_TEXT }, (_, line) => {
    const y = 20 + line * 16;
    const text = `${person}.${page}.${line} 2x${4 + (line % 9)} SPF @ ${12 + (line % 5)}" O.C. ${line * 37 + page}`;
    return `<text x="1250" y="${y}" font-size="11">${text}</text><path d="M20 ${y}H1240" stroke="#999" stroke-width=".5"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE.width}" height="${PAGE.height}">${lines.join("")}</svg>`;
}
