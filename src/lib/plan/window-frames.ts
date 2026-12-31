import { CASING, CASING_STANDS_OUT, casingAround, INTO_OPENING, roomForCasing, SILL_REACH } from "./casings.ts";
import type { CasingRoom, Extent, FrameBar } from "./casings.ts";
import type { Opening, Wall } from "./model.ts";
import { heightsOf } from "./walls.ts";

const SILL_HEIGHT = 0.03;
const SILL_STANDS_OUT = 0.045;
const APRON_STANDS_OUT = 0.01;

const SASH_WIDTH = 0.95;
const POST = { width: 0.07, depth: 0.1 };
const STILE = 0.045;
const TOP_RAIL = 0.045;
const MEETING_RAIL = { height: 0.04, depth: 0.075 };
const BOTTOM_RAIL = 0.065;
const UPPER_SASH_DEPTH = 0.04;
const LOWER_SASH_DEPTH = 0.065;

export function windowFrame(wall: Wall, opening: Opening, walls: Wall[]): FrameBar[] {
  const casing = roomForCasing(wall, opening, walls);
  const sill = roomForCasing(wall, opening, walls, SILL_REACH);
  if (!casing || !sill) {
    return [];
  }
  const { bottom: sillBottom, top } = heightsOf(opening);
  const bottom = sillBottom + SILL_HEIGHT;
  return [
    ...casingAround(casing, { bottom, top }, wall.thickness + CASING_STANDS_OUT * 2),
    ...sillUnder(casing, sill, { thickness: wall.thickness, bottom: sillBottom }),
    ...sashesIn({ ...casing.inner, bottom, top: top - INTO_OPENING }),
  ];
}

function sillUnder(
  casing: CasingRoom,
  sill: CasingRoom,
  { thickness, bottom }: { thickness: number; bottom: number },
): FrameBar[] {
  const top = bottom + SILL_HEIGHT;
  return [
    { ...sill.outer, bottom, top, depth: thickness + SILL_STANDS_OUT * 2 },
    { ...casing.outer, bottom: bottom - CASING, top: bottom, depth: thickness + APRON_STANDS_OUT * 2 },
  ];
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
