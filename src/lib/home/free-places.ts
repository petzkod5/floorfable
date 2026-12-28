import type { ArrangedPiece } from "../arrangement.ts";
import type { Level } from "../house/level.ts";
import { quarterTurns } from "../house/nearest-place.ts";
import { footprint, isBoxInside, outlineOf, overlaps } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { asShown, checkerFor } from "../plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../plan/furniture/arrange.ts";
import { blocksTheWay, isRug } from "../plan/furniture/catalog.ts";
import { isHanging } from "../plan/furniture/hanging.ts";
import { doorClearance } from "../plan/furniture/room-to-furnish.ts";
import { snapToWall } from "../plan/furniture/snap-to-wall.ts";
import { alongLongestSide } from "../plan/furniture/turn-by-room.ts";
import { waysThrough } from "../plan/furniture/ways-through.ts";
import { boundsOf, centroidOf, distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import { round, roundAngle, roundSpot } from "./tidy.ts";

type Search = { level: Level; floor: FloorToArrange; room: Room; piece: ArrangedPiece; most: number };
export type FreePlace = { at: Spot; angle: number; box: Box };

const FINEST_STEP = 0.25;
const MOST_SPOTS = 900;
const LEAST_APART = 0.5;
const OVER_THE_EDGE = 0.1;

export function findFreePlaces(search: Search): FreePlace[] {
  const { floor, room, piece, most } = search;
  const isFree = checkerOf(search);
  const free = (places: Place[]): FreePlace[] =>
    withoutRepeats(places.map((place) => tidy(place))).flatMap((place) => isFree(place) ?? []);
  const spots = spotsIn(room.corners);
  const turns = quarterTurns(alongLongestSide(room.corners)).slice(0, 2);
  const inTheOpen = isHanging(piece) ? [] : free(spots.flatMap((at) => turns.map((angle) => ({ at, angle }))));
  if (isRug(asShown(piece, floor))) {
    return spreadOut(inTheOpen, most);
  }
  const byWalls = free(
    spots.flatMap((at) => {
      const start = { at, angle: 0 };
      const place = snapToWall(floor, piece, start);
      return place === start ? [] : [place];
    }),
  );
  const chosen = spreadOut(byWalls, most);
  const middle = inTheOpen.find(({ at }) => chosen.every((one) => distance(one.at, at) >= LEAST_APART));
  return middle ? [...chosen.slice(0, Math.max(most - 1, 0)), middle] : chosen;
}

function checkerOf({ level, floor, room, piece }: Search): (place: Place) => FreePlace | null {
  const size = asShown(piece, floor);
  const refusalAt = checkerFor(floor, piece);
  const outline = outlineOf(room.corners);
  const clearance = doorClearance(room) * 2;
  const ways = waysThrough(level.placed).map((way) => ({ ...way, depth: way.depth + clearance }));
  const isClearOfDoors = (box: Box): boolean => !blocksTheWay(size) || !ways.some((way) => overlaps(way, box));
  function check({ at, angle }: Place): FreePlace | null {
    const box = footprint({ ...size, at, angle: (angle * Math.PI) / 180 });
    const inner = { ...box, width: withoutEdge(box.width), depth: withoutEdge(box.depth) };
    const isFree =
      isBoxInside(inner, outline) && isClearOfDoors(box) && refusalAt({ at, angle: (angle * Math.PI) / 180 }) === null;
    return isFree ? { at, angle, box } : null;
  }
  return check;
}

function withoutEdge(side: number): number {
  return Math.max(side - OVER_THE_EDGE * 2, side / 2);
}

function tidy({ at, angle }: Place): Place {
  return { at: roundSpot(at), angle: roundAngle((angle * 180) / Math.PI) };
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

function spreadOut(places: FreePlace[], most: number): FreePlace[] {
  const chosen: FreePlace[] = [];
  let rest = places;
  while (chosen.length < most) {
    const next = farthestFrom(chosen, rest);
    if (!next) {
      break;
    }
    chosen.push(next);
    rest = rest.filter(({ at }) => distance(at, next.at) >= LEAST_APART);
  }
  return chosen;
}

function farthestFrom(chosen: FreePlace[], places: FreePlace[]): FreePlace | null {
  let best: FreePlace | null = null;
  let farthest = -1;
  for (const place of places) {
    const reach = Math.min(...chosen.map(({ at }) => distance(at, place.at)));
    if (reach > farthest) {
      best = place;
      farthest = reach;
    }
  }
  return best;
}
