import { clamp } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import type { OpeningKind } from "../plan/schema.ts";
import type { DrawnOpening, DrawnWall, Sketch } from "./sketch.ts";
import { alongLine, besideLine, gapToLine, lengthOf, longerThan, partOfLine, shadowOn, without } from "./spans.ts";
import type { Span } from "./spans.ts";

export type WantedOpening = { kind: OpeningKind; at: Spot; width: number };
type Placed = { refusal: string } | { refusal: null; opening: DrawnOpening };

export const USUAL_WIDTH: Record<OpeningKind, number> = { door: 0.9, window: 1.4, passage: 1.6 };
const FARTHEST = 0.6;
const FROM_CORNER = 0.08;
const BETWEEN_OPENINGS = 0.1;
const MEETING = 0.35;

export function placeInWall({ walls, openings }: Sketch, { kind, at, width }: WantedOpening): Placed {
  const wall = nearestWall(at, walls);
  if (!wall) {
    return { refusal: `There's no wall within ${FARTHEST} m of x ${at.x}, z ${at.z}.` };
  }
  const free = freeStretches(wall, { walls, openings });
  const middle = alongLine(wall, at);
  const place = free
    .filter(longerThan(width))
    .map(({ from, to }) => clamp(middle, from + width / 2, to - width / 2))
    .toSorted((first, second) => Math.abs(first - middle) - Math.abs(second - middle))
    .at(0);
  if (place === undefined || Math.abs(place - middle) > FARTHEST) {
    return { refusal: `There's no room for a ${kind} of ${width} m at x ${at.x}, z ${at.z}. ${describeFree(free)}` };
  }
  return {
    refusal: null,
    opening: { kind, ...partOfLine(wall, { from: place - width / 2, to: place + width / 2 }) },
  };
}

function nearestWall(at: Spot, walls: DrawnWall[]): DrawnWall | undefined {
  return walls
    .map((wall) => ({ wall, gap: gapToLine(wall, at) }))
    .filter(({ gap }) => gap < FARTHEST)
    .toSorted((first, second) => first.gap - second.gap)
    .at(0)?.wall;
}

function freeStretches(wall: DrawnWall, { walls, openings }: Pick<Sketch, "walls" | "openings">): Span[] {
  const length = lengthOf(wall);
  const taken = openings
    .flatMap((opening) => shadowOn(wall, opening, MEETING))
    .map((span) => widen(span, BETWEEN_OPENINGS));
  const corners = [0, length].map((at) => widen({ from: at, to: at }, FROM_CORNER));
  const others = walls.filter((other) => other !== wall);
  const meeting = others.flatMap((other) => whereItMeets(wall, other));
  return without([{ from: 0, to: length }], [...taken, ...corners, ...meeting]);
}

export function whereItMeets(wall: Segment, { start, end, thickness }: DrawnWall): Span[] {
  return [start, end]
    .filter((spot) => Math.abs(besideLine(wall, spot)) < MEETING)
    .map((spot) => alongLine(wall, spot))
    .filter((along) => along > 0 && along < lengthOf(wall))
    .map((along) => widen({ from: along, to: along }, thickness / 2 + FROM_CORNER));
}

function widen({ from, to }: Span, by: number): Span {
  return { from: from - by, to: to + by };
}

function describeFree(free: Span[]): string {
  const longest = Math.max(0, ...free.map(({ from, to }) => to - from));
  return `The longest free stretch of that wall is ${longest.toFixed(1)} m.`;
}
