import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Pose } from "../../stage/pose-store.ts";

type Name = { element: HTMLElement; aside: number; meters: number; width: number };
export type NamePlace = { x: number; row: number; opacity: number };

const IN_FRONT = 78;
const ROWS = [0, 1];
const GAP = 6;
const FADE_WIDTH = 40;
const FAINTEST = 0.4;

export function asideOfBearing({ heading }: Pose, bearing: number, facing: number): number {
  return shortest(toDegrees(heading) - facing + bearing);
}

export function asideOfSpot({ x, z, heading }: Pose, spot: Spot): number {
  return shortest(toDegrees(heading - Math.atan2(x - spot.x, z - spot.z)));
}

export function isInFront(aside: number): boolean {
  return Math.abs(aside) < IN_FRONT;
}

export function placeOnStrip(aside: number, stripWidth: number): number {
  return (0.5 + aside / (IN_FRONT * 2)) * stripWidth;
}

export function placeNames(names: Name[], stripWidth: number): Map<HTMLElement, NamePlace> {
  const places = new Map<HTMLElement, NamePlace>();
  const taken: (NamePlace & { reach: number })[] = [];
  const nearestFirst = names
    .filter(({ aside }) => isInFront(aside))
    .toSorted((first, second) => first.meters - second.meters);
  for (const { element, aside, width } of nearestFirst) {
    const x = placeOnStrip(aside, stripWidth);
    const reach = (width + GAP) / 2;
    const row = ROWS.find((candidate) =>
      taken.every((other) => other.row !== candidate || Math.abs(other.x - x) >= other.reach + reach),
    );
    const toEdge = Math.min(x, stripWidth - x) - reach;
    if (row !== undefined && toEdge > 0) {
      const place = { x, row, opacity: Math.min(1, FAINTEST + toEdge / FADE_WIDTH) };
      taken.push({ ...place, reach });
      places.set(element, place);
    }
  }
  return places;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

function shortest(degrees: number): number {
  return degrees - 360 * Math.round(degrees / 360);
}
