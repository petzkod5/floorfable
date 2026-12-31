import { facing } from "../box.ts";
import { dot } from "../first-wall.ts";
import type { Spot } from "../geometry.ts";
import { alongAt } from "./cabinet-ends.ts";
import { toTenths } from "./cabinets.ts";
import type { WallPart } from "./footing.ts";

export type Strip = { start: Spot; angle: number; width: number };
type Heights = { bottom: number; top: number };
type Backed = Heights & { face: number };
export type WallArea = Backed & { from: number; to: number };

const SAME_WAY = 0.9999;
const FARTHEST_WALL = 0.05;

export function wallAreas(strip: Strip, parts: WallPart[], heights: Heights): WallArea[] {
  const stretches = parts.flatMap((part) => stretchBehind(strip, part, heights));
  const cuts = [...new Set(stretches.flatMap(({ from, to }) => [from, to]))].toSorted((one, other) => one - other);
  const areas: WallArea[] = [];
  for (const [index, from] of cuts.slice(0, -1).entries()) {
    const to = cuts[index + 1] ?? from;
    for (const backed of joinHeights(stretches.filter((one) => one.from <= from && one.to >= to))) {
      const before = areas.find((area) => area.to === from && isSameBand(area, backed));
      if (before) {
        before.to = to;
      } else {
        areas.push({ ...backed, from, to });
      }
    }
  }
  return areas;
}

function stretchBehind(
  { start, angle, width }: Strip,
  { box, isSolid, ...wall }: WallPart,
  heights: Heights,
): WallArea[] {
  const along = alongAt(angle);
  const offset = { x: box.at.x - start.x, z: box.at.z - start.z };
  const face = toTenths(dot(offset, facing(angle)) + box.depth / 2);
  if (!isSolid || Math.abs(dot(box.along, along)) < SAME_WAY || Math.abs(face) > FARTHEST_WALL) {
    return [];
  }
  const middle = dot(offset, along);
  const from = toTenths(Math.max(0, middle - box.width / 2));
  const to = toTenths(Math.min(width, middle + box.width / 2));
  const bottom = Math.max(heights.bottom, wall.bottom);
  const top = Math.min(heights.top, wall.top);
  return to > from && top > bottom ? [{ from, to, bottom, top, face }] : [];
}

function joinHeights(stretches: WallArea[]): Backed[] {
  const joined: Backed[] = [];
  for (const { bottom, top, face } of stretches.toSorted((one, other) => one.bottom - other.bottom)) {
    const below = joined.at(-1);
    if (below && bottom <= below.top) {
      below.top = Math.max(below.top, top);
      below.face = Math.max(below.face, face);
    } else {
      joined.push({ bottom, top, face });
    }
  }
  return joined;
}

function isSameBand(first: Backed, second: Backed): boolean {
  return first.bottom === second.bottom && first.top === second.top && first.face === second.face;
}
