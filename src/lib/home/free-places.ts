import { quarterTurns } from "../house/nearest-place.ts";
import { asShown } from "../plan/furniture/arrange.ts";
import type { Place } from "../plan/furniture/arrange.ts";
import { linesUpByItself } from "../plan/furniture/cabinet-joints.ts";
import { isRug } from "../plan/furniture/catalog.ts";
import { snapToWall } from "../plan/furniture/snap-to-wall.ts";
import { alongLongestSide } from "../plan/furniture/turn-by-room.ts";
import { boundsOf, centroidOf, distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { checkerOf } from "./check-place.ts";
import type { FreePlace, PlaceToCheck } from "./check-place.ts";
import { findPlacesInRows } from "./places-in-rows.ts";
import { LEAST_APART, spreadOut } from "./spread-out.ts";
import { tidyingFor } from "./tidy-piece.ts";
import { round } from "./tidy.ts";

type Search = PlaceToCheck & { most: number };

const FINEST_STEP = 0.25;
const MOST_SPOTS = 900;

export function findFreePlaces(search: Search): FreePlace[] {
  const { floor, room, piece, most } = search;
  const isFree = checkerOf(search);
  const { tidyPlace } = tidyingFor(piece);
  const free = (places: Place[]): FreePlace[] =>
    withoutRepeats(places.map((place) => tidyPlace(place))).flatMap((place) => isFree(place) ?? []);
  const spots = spotsIn(room.corners);
  const turned = turnedBothWays(spots, room.corners);
  if (linesUpByItself(piece)) {
    return findPlacesInRows({ floor, room, piece, most }, turned, free);
  }
  const inTheOpen = free(turned);
  if (isRug(asShown(piece, floor))) {
    return spreadOut(inTheOpen, { most });
  }
  const byWalls = free(
    spots.flatMap((at) => {
      const start = { at, angle: 0 };
      const place = snapToWall(floor, piece, start);
      return place === start ? [] : [place];
    }),
  );
  const chosen = spreadOut(byWalls, { most });
  const middle = inTheOpen.find(({ at }) => chosen.every((one) => distance(one.at, at) >= LEAST_APART));
  return middle ? [...chosen.slice(0, Math.max(most - 1, 0)), middle] : chosen;
}

function turnedBothWays(spots: Spot[], corners: Spot[]): Place[] {
  const turns = quarterTurns(alongLongestSide(corners)).slice(0, 2);
  return spots.flatMap((at) => turns.map((angle) => ({ at, angle })));
}

function withoutRepeats(places: Place[]): Place[] {
  return [...new Map(places.map((place) => [`${place.at.x} ${place.at.z} ${place.angle}`, place])).values()];
}

function spotsIn(corners: Spot[]): Spot[] {
  const { left, right, top, bottom } = boundsOf(corners);
  const step = Math.max(FINEST_STEP, Math.sqrt(((right - left) * (bottom - top)) / MOST_SPOTS));
  const middle = centroidOf(corners);
  const across = stepsBetween(left, right, step);
  const down = stepsBetween(top, bottom, step);
  return [middle, ...across.flatMap((x) => down.map((z) => ({ x, z })))].toSorted(
    (first, second) => distance(first, middle) - distance(second, middle),
  );
}

function stepsBetween(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.max(Math.floor((to - from) / step), 1) }, (_, index) =>
    round(from + (index + 0.5) * step),
  );
}
