import { hasText } from "../has-text.ts";
import { clamp, distance, polygonArea } from "./geometry.ts";
import type { Spot } from "./geometry.ts";
import { bridgeGaps, joinWalls, straighten } from "./joins.ts";
import type { Plan, Room, Wall } from "./model.ts";
import { placeOpening } from "./openings.ts";
import { hasFiniteEnds, isFinitePixel, pixelLength } from "./pixels.ts";
import type { SavedPlan } from "./saved-plan.ts";
import { findScale } from "./scale.ts";
import type { Pixel, RawPlan } from "./schema.ts";
import { traceStairs } from "./trace-stairs.ts";

type SavedWall = SavedPlan["walls"][number];
type ToSpot = (pixel: Pixel) => Spot;
export type PixelBounds = { left: number; right: number; top: number; bottom: number };

const FEWEST_WALLS = 3;
const SHORTEST_WALL_PIXELS = 2;
const SMALLEST_ROOM = 0.3;
const SMALLEST_HOME = 0.5;
const LARGEST_HOME = 200;

export class UnusablePlanError extends Error {
  override name = "UnusablePlanError";
}

export function buildPlan(raw: SavedPlan): Plan {
  const drawn = findUsableWalls(raw);
  const corners = drawn.flatMap(({ start, end }) => [start, end]);
  const bounds = findBounds(corners);
  const { scale, warnings } = findScale(raw, bounds.right - bounds.left);
  const { metersPerPixel } = scale;
  requirePossibleSize(corners, metersPerPixel);
  requirePossibleSize([...corners, ...cornersBesideWalls(raw)], metersPerPixel);
  const center = raw.fixed?.center ?? middleOfBounds(bounds);
  const toSpot = makeToSpot(center, metersPerPixel);

  const openings = raw.openings
    .filter((opening) => hasFiniteEnds(opening))
    .map((opening) => ({ ...opening, start: toSpot(opening.start), end: toSpot(opening.end) }));
  const traced = drawn.map((wall) => traceWall(wall, metersPerPixel, toSpot));
  const walls = joinWalls(bridgeGaps(traced, openings));
  const unplaced = raw.openings.length - openings.filter((opening) => placeOpening(walls, opening)).length;

  return {
    walls,
    rooms: traceRooms(raw, toSpot),
    stairs: traceStairs(raw, metersPerPixel, toSpot),
    width: (bounds.right - bounds.left) * metersPerPixel,
    depth: (bounds.bottom - bounds.top) * metersPerPixel,
    center,
    place: raw.fixed?.place ?? null,
    scale,
    warnings: [...raw.notes, ...warnings, ...describeUnplaced(unplaced)],
    unplaced,
  };
}

function findUsableWalls(raw: SavedPlan): SavedWall[] {
  if (hasText(raw.problem)) {
    throw new UnusablePlanError(raw.problem);
  }
  const drawn = raw.walls.filter((wall) => hasFiniteEnds(wall) && pixelLength(wall) > SHORTEST_WALL_PIXELS);
  if (drawn.length < FEWEST_WALLS) {
    throw new UnusablePlanError("Too few walls could be made out. Try a sharper or more tightly cropped picture.");
  }
  return drawn;
}

function requirePossibleSize(corners: Pixel[], metersPerPixel: number): void {
  const { left, right, top, bottom } = findBounds(corners);
  const longestSide = Math.max(right - left, bottom - top) * metersPerPixel;
  const isPossible = longestSide >= SMALLEST_HOME && longestSide <= LARGEST_HOME;
  if (!isPossible) {
    throw new UnusablePlanError(
      "The size of this home couldn't be worked out. Try again, or use a picture that shows its measurements clearly.",
    );
  }
}

function cornersBesideWalls({ rooms, stairs }: RawPlan): Pixel[] {
  const outlines = [...rooms.map(({ corners }) => corners), ...stairs.map(({ path }) => path)];
  return outlines.flat().filter((pixel) => isFinitePixel(pixel));
}

export function findBounds(corners: Pixel[]): PixelBounds {
  const across = corners.map(({ x }) => x);
  const down = corners.map(({ y }) => y);
  return { left: Math.min(...across), right: Math.max(...across), top: Math.min(...down), bottom: Math.max(...down) };
}

function middleOfBounds({ left, right, top, bottom }: PixelBounds): Pixel {
  return { x: (left + right) / 2, y: (top + bottom) / 2 };
}

function makeToSpot(center: Pixel, metersPerPixel: number): ToSpot {
  return ({ x, y }) => ({ x: (x - center.x) * metersPerPixel, z: (y - center.y) * metersPerPixel });
}

function traceWall(wall: SavedWall, metersPerPixel: number, toSpot: ToSpot): Wall {
  const { start, end } = straighten({ start: toSpot(wall.start), end: toSpot(wall.end) });
  const usualThickness = wall.exterior ? 0.2 : 0.12;
  const thickness = wall.thickness > 0 ? wall.thickness * metersPerPixel : usualThickness;
  return {
    start,
    end,
    length: distance(start, end),
    thickness: clamp(thickness, 0.08, 0.5),
    exterior: wall.exterior,
    extendStart: 0,
    extendEnd: 0,
    openings: [],
    ...(wall.byHand && { byHand: wall.byHand }),
  };
}

function traceRooms(raw: RawPlan, toSpot: ToSpot): Room[] {
  return raw.rooms
    .map(({ name, kind, corners: pixels }) => {
      const corners = pixels.filter((pixel) => isFinitePixel(pixel)).map((pixel) => toSpot(pixel));
      return { name, kind, corners, area: polygonArea(corners) };
    })
    .filter(({ corners, area }) => corners.length >= 3 && area > SMALLEST_ROOM);
}

function describeUnplaced(count: number): string[] {
  if (count === 0) {
    return [];
  }
  const subject = count === 1 ? "door or window" : "doors or windows";
  const verb = count === 1 ? "was" : "were";
  return [`${count} ${subject} couldn't be matched to a wall and ${verb} left out.`];
}
