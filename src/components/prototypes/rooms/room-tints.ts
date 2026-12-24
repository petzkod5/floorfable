import type { PaintColor } from "../../../lib/plan/paint/coats.ts";
import type { RoomKind } from "../../../lib/plan/schema.ts";

type Rgb = [red: number, green: number, blue: number];

const PAPER: Rgb = [246, 246, 243];
const PAINT_SHARE = 0.55;
export const WHOLE_HOME = "#c9d3d1";
const TINTS: Partial<Record<RoomKind, string>> = {
  living: "#b9c9a8",
  bedroom: "#b3c3dc",
  kitchen: "#ecd189",
  bathroom: "#a9d2d2",
  hallway: "#d5bfd6",
  dining: "#e5b89f",
  office: "#c3bfdf",
};

export function tintFor(kind: RoomKind | null, paint: PaintColor): string {
  if (paint !== null) {
    return mix(readHex(paint), PAPER, PAINT_SHARE);
  }
  return (kind && TINTS[kind]) ?? WHOLE_HOME;
}

function mix(from: Rgb, to: Rgb, share: number): string {
  const blend = (one: number, other: number): string =>
    Math.round(one * share + other * (1 - share))
      .toString(16)
      .padStart(2, "0");
  return `#${blend(from[0], to[0])}${blend(from[1], to[1])}${blend(from[2], to[2])}`;
}

function readHex(color: string): Rgb {
  const read = (start: number): number => Number.parseInt(color.slice(start, start + 2), 16);
  return [read(1), read(3), read(5)];
}
