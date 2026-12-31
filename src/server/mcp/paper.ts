import { promisify } from "node:util";
import { crc32, deflate } from "node:zlib";

import { crossingsAt } from "../../lib/plan/geometry.ts";
import type { Spot } from "../../lib/plan/geometry.ts";

export type Paper = { width: number; height: number; dots: Uint8Array };
export type Ink = keyof typeof INKS;

const INKS = {
  paper: [255, 255, 255],
  room: [239, 233, 222],
  outdoors: [214, 228, 204],
  wall: [43, 46, 51],
  door: [226, 170, 98],
  window: [104, 164, 214],
  stairs: [196, 190, 204],
  furniture: [178, 196, 214],
  outline: [84, 104, 128],
  roomMark: [168, 44, 76],
  pieceMark: [20, 24, 32],
} as const;
const NAMES = Object.keys(INKS);
const SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");
const BITS_PER_DOT = 8;
const WITH_PALETTE = 3;
const squeeze = promisify(deflate);

export function newPaper(width: number, height: number): Paper {
  return { width, height, dots: new Uint8Array(width * height) };
}

export function fillShape({ width, height, dots }: Paper, corners: Spot[], ink: Ink): void {
  const color = NAMES.indexOf(ink);
  const down = corners.map(({ z }) => z);
  const last = Math.min(height - 1, Math.floor(Math.max(...down)));
  for (let row = Math.max(0, Math.floor(Math.min(...down))); row <= last; row++) {
    const crossings = crossingsAt(row + 0.5, corners).toSorted((first, second) => first - second);
    for (let index = 0; index + 1 < crossings.length; index += 2) {
      const from = Math.max(0, Math.round(crossings[index] ?? 0));
      const to = Math.min(width, Math.round(crossings[index + 1] ?? 0));
      dots.fill(color, row * width + from, row * width + Math.max(from, to));
    }
  }
}

export async function toPng({ width, height, dots }: Paper): Promise<Buffer> {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.writeUInt8(BITS_PER_DOT, 8);
  header.writeUInt8(WITH_PALETTE, 9);
  const rows = Buffer.alloc((width + 1) * height);
  for (let row = 0; row < height; row++) {
    rows.set(dots.subarray(row * width, (row + 1) * width), row * (width + 1) + 1);
  }
  return Buffer.concat([
    SIGNATURE,
    chunkOf("IHDR", header),
    chunkOf("PLTE", Buffer.from(Object.values(INKS).flat())),
    chunkOf("IDAT", await squeeze(rows)),
    chunkOf("IEND", Buffer.alloc(0)),
  ]);
}

function chunkOf(type: string, content: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(content.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), content]);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}
