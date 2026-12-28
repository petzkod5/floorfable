import { clamp } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { MIN_OPENING } from "../plan/joins.ts";
import type { OpeningKind } from "../plan/schema.ts";
import { blockersIn } from "./opening-blockers.ts";
import type { Blocker } from "./opening-blockers.ts";
import type { DrawnOpening, DrawnWall, Sketch } from "./sketch.ts";
import { alongLine, gapToLine, lengthOf, longerThan, overlapOf, partOfLine, shadowOn, without } from "./spans.ts";
import type { Span } from "./spans.ts";

export type WantedOpening = {
  kind: OpeningKind;
  at: Spot;
  width: number;
  before?: Segment;
  staysPut?: boolean;
};
type Placed = { refusal: string } | { refusal: null; opening: DrawnOpening };

export const USUAL_WIDTH: Record<OpeningKind, number> = { door: 0.9, window: 1.4, passage: 1.6 };
const FARTHEST = 0.6;
const IN_WALL = 0.05;
const HOLD = 0.1;
const ROUNDING = 0.001;

export function placeInWall(sketch: Sketch, wanted: WantedOpening): Placed {
  const { kind, at, before, staysPut = false } = wanted;
  if (wanted.width < MIN_OPENING - ROUNDING) {
    return { refusal: `A ${kind} can't be narrower than ${MIN_OPENING} m, or 1 ft.` };
  }
  const width = Math.max(wanted.width, MIN_OPENING + ROUNDING);
  const wall = nearestWall(at, sketch.walls, before);
  if (!wall) {
    return { refusal: `There's no wall there. The nearest is more than ${FARTHEST} m from x ${at.x}, z ${at.z}.` };
  }
  const blockers = blockersIn(wall, sketch, before);
  const free = without(
    [{ from: 0, to: lengthOf(wall) }],
    blockers.map(({ span }) => span),
  );
  const middle = alongLine(wall, at);
  const place = free
    .filter(longerThan(width - ROUNDING))
    .map(({ from, to }) => clamp(middle, from + width / 2, Math.max(from + width / 2, to - width / 2)))
    .toSorted((first, second) => Math.abs(first - middle) - Math.abs(second - middle))
    .at(0);
  if (place === undefined || Math.abs(place - middle) > (staysPut ? ROUNDING * 2 : FARTHEST)) {
    const span = { from: middle - width / 2, to: middle + width / 2 };
    return { refusal: `The ${kind} ${describeFault(span, blockers, lengthOf(wall))}. ${describeFree(free)}` };
  }
  return {
    refusal: null,
    opening: { kind, ...partOfLine(wall, { from: place - width / 2, to: place + width / 2 }) },
  };
}

export function nearestWall(at: Spot, walls: DrawnWall[], before?: Segment): DrawnWall | undefined {
  const isOwn = (wall: DrawnWall): boolean => before !== undefined && shadowOn(wall, before, IN_WALL).length > 0;
  return walls
    .map((wall) => ({ wall, gap: gapToLine(wall, at) }))
    .filter(({ gap }) => gap < FARTHEST)
    .map(({ wall, gap }) => ({ wall, gap: isOwn(wall) ? gap - HOLD : gap }))
    .toSorted((first, second) => first.gap - second.gap)
    .at(0)?.wall;
}

function describeFault(wanted: Span, blockers: Blocker[], length: number): string {
  if (wanted.to - wanted.from > length) {
    return "is wider than the wall is long";
  }
  const hit = blockers.find(({ span }) => overlapOf(span, wanted).some(longerThan(ROUNDING)));
  return hit?.fault ?? "has no room there";
}

function describeFree(free: Span[]): string {
  const longest = Math.max(0, ...free.map(({ from, to }) => to - from));
  return `The longest free stretch of that wall is ${longest.toFixed(1)} m.`;
}
