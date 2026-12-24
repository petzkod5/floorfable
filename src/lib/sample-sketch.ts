import type { OpeningKind, Pixel, RawPlan, RoomKind } from "./plan/schema.ts";

export type Feet = [x: number, y: number];
type RawWall = RawPlan["walls"][number];
type RawStair = RawPlan["stairs"][number];
export type Sketch = {
  outerWall: (from: Feet, to: Feet) => RawWall;
  innerWall: (from: Feet, to: Feet) => RawWall;
  opening: (kind: OpeningKind, from: Feet, to: Feet) => RawPlan["openings"][number];
  room: (name: string, kind: RoomKind, ...corners: Feet[]) => RawPlan["rooms"][number];
  stair: (way: RawStair["way"], ...path: Feet[]) => RawStair;
  span: (feet: number, from: Feet, to: Feet) => RawPlan["dimensions"][number];
};

const METERS_PER_FOOT = 0.3048;
const PIXELS_PER_FOOT = 30;
const MARGIN: Pixel = { x: 150, y: 160 };
const STAIR_FEET = 3.3;

export function sketchFrom([left, top]: Feet): Sketch {
  const toPixel = ([x, y]: Feet): Pixel => ({
    x: MARGIN.x + (x - left) * PIXELS_PER_FOOT,
    y: MARGIN.y + (y - top) * PIXELS_PER_FOOT,
  });
  const wall = (from: Feet, to: Feet): Pick<RawWall, "start" | "end"> => ({ start: toPixel(from), end: toPixel(to) });
  return {
    outerWall: (from, to) => ({ ...wall(from, to), thickness: 20, exterior: true }),
    innerWall: (from, to) => ({ ...wall(from, to), thickness: 12, exterior: false }),
    opening: (kind, from, to) => ({ kind, start: toPixel(from), end: toPixel(to) }),
    room: (name, kind, ...corners) => ({ name, kind, corners: corners.map((corner) => toPixel(corner)) }),
    stair: (way, ...path) => ({
      way,
      path: path.map((spot) => toPixel(spot)),
      width: STAIR_FEET * PIXELS_PER_FOOT,
    }),
    span: (feet, from, to) => ({ meters: feet * METERS_PER_FOOT, start: toPixel(from), end: toPixel(to) }),
  };
}

export function box(left: number, top: number, right: number, bottom: number): Feet[] {
  return [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ];
}

export function pictureSize([width, depth]: Feet): { width: number; height: number } {
  return { width: width * PIXELS_PER_FOOT + MARGIN.x * 2, height: depth * PIXELS_PER_FOOT + MARGIN.y * 2 };
}
