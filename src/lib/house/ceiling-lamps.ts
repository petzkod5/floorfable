import { boxAround, distanceToBox, outlineOf, overlaps, wallBox } from "../plan/box.ts";
import { boundsOf, centroidOf, clamp, distance, isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan, Room, Wall } from "../plan/model.ts";

export type CeilingLamp = { at: Spot; radius: number; strength: number };
type Obstacles = { walls: Wall[]; openings: Spot[][] };
type Place = { at: Spot; gap: number };

const STEPS = 24;
const OPEN_ENOUGH = 0.7;
const CLEAR_ENOUGH = 1;
const FROM_THE_NEAREST_EDGE = 0.1;
const SMALLEST = 0.1;
const LARGEST = 0.22;
const RADIUS_PER_METER = 0.05;
const STRENGTH_AT_LEAST = 0.55;
const STRENGTH_PER_SQUARE_METER = 0.1;
const STRENGTH_AT_MOST = 4.5;
const DIMMED_BESIDE_BED_LAMPS = 0.5;

export function ceilingLamps({ rooms, walls }: Plan, openings: Spot[][]): CeilingLamp[] {
  const obstacles = { walls, openings };
  return rooms
    .filter(({ kind }) => kind !== "outdoor")
    .flatMap((room) => {
      const place = placeForLamp(room, obstacles);
      return place && place.gap >= SMALLEST + FROM_THE_NEAREST_EDGE ? [lampAt(place, room)] : [];
    });
}

function lampAt({ at, gap }: Place, { area, kind }: Room): CeilingLamp {
  const wanted = clamp(Math.sqrt(area) * RADIUS_PER_METER, SMALLEST, LARGEST);
  const strength = clamp(area * STRENGTH_PER_SQUARE_METER, STRENGTH_AT_LEAST, STRENGTH_AT_MOST);
  return {
    at,
    radius: Math.min(wanted, gap - FROM_THE_NEAREST_EDGE),
    strength: kind === "bedroom" ? strength * DIMMED_BESIDE_BED_LAMPS : strength,
  };
}

function placeForLamp({ corners }: Room, { walls, openings }: Obstacles): Place | null {
  const middle = centroidOf(corners);
  const around = boxAround(boundsOf(corners), 0);
  const inTheWay = [
    ...[corners, ...openings].flatMap((outline) => outlineOf(outline).edges),
    ...walls.map((wall) => wallBox(wall)),
  ].filter((box) => overlaps(box, around));
  const gapAt = (spot: Spot): number => Math.min(...inTheWay.map((box) => distanceToBox(spot, box)));
  const places = [middle, ...gridOver(corners)]
    .filter((spot) => isInside(spot, corners) && !openings.some((opening) => isInside(spot, opening)))
    .map((at) => ({ at, gap: gapAt(at) }));
  const enough = Math.min(CLEAR_ENOUGH, Math.max(...places.map(({ gap }) => gap)) * OPEN_ENOUGH);
  const [best] = places
    .filter(({ gap }) => gap >= enough)
    .toSorted((one, other) => distance(one.at, middle) - distance(other.at, middle));
  return best ?? null;
}

function gridOver(corners: Spot[]): Spot[] {
  const { left, right, top, bottom } = boundsOf(corners);
  return Array.from({ length: (STEPS + 1) ** 2 }, (_, index) => ({
    x: left + ((right - left) * (index % (STEPS + 1))) / STEPS,
    z: top + ((bottom - top) * Math.floor(index / (STEPS + 1))) / STEPS,
  }));
}
