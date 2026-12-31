import type { ArrangedPiece } from "../arrangement.ts";
import { dot } from "../plan/first-wall.ts";
import { asShown } from "../plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../plan/furniture/arrange.ts";
import { jointsFor } from "../plan/furniture/cabinet-joints.ts";
import type { Joint, JointKind } from "../plan/furniture/cabinet-joints.ts";
import { isCorner } from "../plan/furniture/cabinets.ts";
import type { Size } from "../plan/furniture/catalog.ts";
import { flushPlace, placesInCorners, snappingToRow } from "../plan/furniture/snap-cabinet.ts";
import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import type { FreePlace } from "./check-place.ts";
import { LEAST_APART, spreadOut } from "./spread-out.ts";

type Search = { floor: FloorToArrange; room: Room; piece: ArrangedPiece; most: number };

const FIRST_KINDS = new Set<JointKind>(["over-range", "under-cabinet", "beside"]);
const SAME_PLACE = 0.01;
const ALMOST_SQUARE = 0.1;

export function findPlacesInRows(
  { floor, room, piece, most }: Search,
  spots: Place[],
  free: (places: Place[]) => FreePlace[],
): FreePlace[] {
  const joints = jointsFor(floor, piece);
  const flush = (some: Joint[]): FreePlace[] => free(some.map((joint) => flushPlace(floor, piece, joint)));
  const atEnds = { places: flush(joints.filter(({ kind }) => kind === "beside")), leastApart: SAME_PLACE };
  const inCorners = { places: free(placesInCorners(floor, piece, cornersOfRoom(room, asShown(piece, floor)))) };
  const isForCorners = piece.kind === "cabinet" && isCorner(piece.type);
  const snap = snappingToRow(floor, piece);
  const snapped = spots.map((wanted) => ({ wanted, place: snap(wanted) }));
  const moved = snapped.filter((one) => isMoved(one)).map(({ place }) => place);
  const unmoved = snapped.filter((one) => !isMoved(one)).map(({ place }) => place);
  const bestFirst: { places: FreePlace[]; leastApart?: number }[] = [
    { places: flush(joints.filter(({ kind }) => kind === "over-range")), leastApart: SAME_PLACE },
    { places: flush(joints.filter(({ kind }) => kind === "under-cabinet")) },
    ...(isForCorners ? [inCorners, atEnds] : [atEnds, inCorners]),
    { places: flush(joints.filter(({ kind }) => !FIRST_KINDS.has(kind))) },
    { places: free(moved) },
  ];
  let chosen: FreePlace[] = [];
  for (const { places, leastApart = LEAST_APART } of bestFirst) {
    chosen = spreadOut(places, { most, chosen, leastApart });
  }
  const inTheOpen = free(unmoved).find(({ at }) => chosen.every((one) => distance(one.at, at) >= LEAST_APART));
  return inTheOpen && (most > 1 || chosen.length === 0) ? [...chosen.slice(0, most - 1), inTheOpen] : chosen;
}

function isMoved({ wanted, place }: { wanted: Place; place: Place }): boolean {
  return place.at !== wanted.at;
}

function cornersOfRoom({ corners }: Room, { width, depth }: Size): Place[] {
  return corners.flatMap((corner, index) => {
    const toNext = wayTo(corner, corners[(index + 1) % corners.length] ?? corner);
    const toLast = wayTo(corner, corners.at(index - 1) ?? corner);
    if (Math.abs(dot(toNext, toLast)) > ALMOST_SQUARE) {
      return [];
    }
    return [[toNext, toLast] as const, [toLast, toNext] as const].map(([along, out]) => ({
      at: away(away(corner, along, width / 2), out, depth / 2),
      angle: Math.atan2(out.x, out.z),
    }));
  });
}

function wayTo(from: Spot, to: Spot): Spot {
  const length = Math.max(distance(from, to), Number.EPSILON);
  return { x: (to.x - from.x) / length, z: (to.z - from.z) / length };
}
