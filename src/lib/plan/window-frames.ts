import type { Opening, Wall } from "./model.ts";
import { DOOR_TOP, WINDOW_SILL } from "./walls.ts";

type Extent = { from: number; to: number; bottom: number; top: number };
export type FrameBar = Extent & { depth: number };

const CASING = 0.07;
const CASING_STANDS_OUT = 0.016;
const INTO_OPENING = 0.012;
const SILL_HEIGHT = 0.03;
const SILL_STANDS_OUT = 0.045;
const SILL_OVERHANG = 0.02;
const APRON_STANDS_OUT = 0.01;

const SASH_WIDTH = 0.95;
const POST = { width: 0.07, depth: 0.1 };
const STILE = 0.045;
const TOP_RAIL = 0.045;
const MEETING_RAIL = { height: 0.04, depth: 0.075 };
const BOTTOM_RAIL = 0.065;
const UPPER_SASH_DEPTH = 0.04;
const LOWER_SASH_DEPTH = 0.065;

export function windowFrame(wall: Wall, opening: Opening): FrameBar[] {
  const inside = {
    from: opening.from + INTO_OPENING,
    to: opening.to - INTO_OPENING,
    bottom: WINDOW_SILL + SILL_HEIGHT,
    top: DOOR_TOP - INTO_OPENING,
  };
  return [...casingAround(wall, opening, inside), ...sashesIn(inside)];
}

function casingAround(wall: Wall, opening: Opening, inside: Extent): FrameBar[] {
  const casing = reachAround(wall, opening, CASING);
  const sill = reachAround(wall, opening, CASING + SILL_OVERHANG);
  const depth = wall.thickness + CASING_STANDS_OUT * 2;
  const { bottom, top } = inside;
  return [
    { from: casing.from, to: inside.from, bottom, top, depth },
    { from: inside.to, to: casing.to, bottom, top, depth },
    { ...casing, bottom: top, top: DOOR_TOP + CASING, depth },
    { ...sill, bottom: WINDOW_SILL, top: bottom, depth: wall.thickness + SILL_STANDS_OUT * 2 },
    { ...casing, bottom: WINDOW_SILL - CASING, top: WINDOW_SILL, depth: wall.thickness + APRON_STANDS_OUT * 2 },
  ];
}

function reachAround(wall: Wall, { from, to }: Opening, reach: number): Pick<Extent, "from" | "to"> {
  const before = wall.openings.filter((other) => other.to <= from).map((other) => other.to);
  const after = wall.openings.filter((other) => other.from >= to).map((other) => other.from);
  return {
    from: Math.max(from - reach, -wall.extendStart, ...before),
    to: Math.min(to + reach, wall.length + wall.extendEnd, ...after),
  };
}

function sashesIn({ from, to, bottom, top }: Extent): FrameBar[] {
  const count = Math.max(1, Math.round((to - from) / SASH_WIDTH));
  const width = (to - from - POST.width * (count - 1)) / count;
  const starts = Array.from({ length: count }, (_, index) => from + index * (width + POST.width));
  const posts = starts
    .slice(1)
    .map((start) => ({ from: start - POST.width, to: start, bottom, top, depth: POST.depth }));
  return [...posts, ...starts.flatMap((start) => slidingSashes({ from: start, to: start + width, bottom, top }))];
}

function slidingSashes({ from, to, bottom, top }: Extent): FrameBar[] {
  const middle = (bottom + top) / 2;
  const meeting = { bottom: middle - MEETING_RAIL.height / 2, top: middle + MEETING_RAIL.height / 2 };
  const between = { from: from + STILE, to: to - STILE };
  const upper = { bottom: meeting.top, top, depth: UPPER_SASH_DEPTH };
  const lower = { bottom, top: meeting.bottom, depth: LOWER_SASH_DEPTH };
  return [
    { from, to: between.from, ...upper },
    { from: between.to, to, ...upper },
    { ...between, ...upper, bottom: top - TOP_RAIL },
    { from, to, ...meeting, depth: MEETING_RAIL.depth },
    { from, to: between.from, ...lower },
    { from: between.to, to, ...lower },
    { ...between, ...lower, top: bottom + BOTTOM_RAIL },
  ];
}
