import { distance } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { isByHand } from "./by-hand.ts";
import { drawRooms } from "./draw-rooms.ts";
import type { Drawn } from "./draw-rooms.ts";
import { moveOutline } from "./move-outline.ts";
import { rideAlong } from "./ride-along.ts";
import type { Ride } from "./ride-along.ts";
import type { DrawnWall, Sketch } from "./sketch.ts";
import { alongLine, areParallel, lengthOf, longerThan, partOfLine, shadowOn, without } from "./spans.ts";
import { stretchWalls } from "./stretch-walls.ts";
import { runOf, shiftRun, shiftSpot, snapSpan } from "./wall-run.ts";
import type { Shift } from "./wall-run.ts";
import { edgesBeside, NEAR } from "./wall-stretches.ts";
import type { Stretch } from "./wall-stretches.ts";

type Cut = { moved: (Ride & { wall: DrawnWall })[]; rest: DrawnWall[] };

export const SHORTEST_WALL = 0.3;
const ON_WALL = 0.3;
const ON_TOP = 0.1;
const SHORTEST_REST = 0.1;
const STANDING_STILL = 0.001;

export function moveWall(sketch: Sketch, stretch: Stretch, by: Spot): Drawn {
  const isFree = edgesBeside(stretch.line, sketch.rooms).length === 0;
  return moveRun(sketch, runOf(sketch, stretch), by, isFree ? stretch.wall : null);
}

export function moveRun(sketch: Sketch, run: Segment, by: Spot, alone: DrawnWall | null = null): Drawn {
  const shift = shiftRun(run, by, sketch);
  if (Math.hypot(shift.by.x, shift.by.z) < STANDING_STILL) {
    return { refusal: "A wall only moves sideways. Move its ends to make it longer or shorter." };
  }
  if (lengthOf(shift.to) < SHORTEST_WALL || alongLine(run, shift.to.end) < alongLine(run, shift.to.start)) {
    return { refusal: "The wall would have no length left there." };
  }
  const { moved, rest } = cutOut(sketch.walls, shift, alone);
  const { walls, stretched, isGone } = stretchWalls(rest, shift, sketch.rooms);
  if (isGone) {
    return { refusal: "A wall that meets it would have no length left." };
  }
  const placed = [...moved.map(({ wall }) => wall), ...stretched];
  if (moved.some(({ to }) => liesOn(to, walls))) {
    return { refusal: "There's already a wall there." };
  }
  const next = sketch.rooms.map((room, from) => (alone ? { from, room } : moveOutline(room, from, shift)));
  const openings = sketch.openings.map((opening) => rideAlong(opening, moved));
  return drawRooms(sketch, next, { standing: walls, placed, openings });
}

export function liesOn(line: Segment, walls: Segment[]): boolean {
  return walls.some((wall) => shadowOn(line, wall, ON_TOP).some(longerThan(NEAR)));
}

function cutOut(walls: DrawnWall[], shift: Shift, alone: DrawnWall | null): Cut {
  const cut: Cut = { moved: [], rest: [] };
  for (const wall of walls) {
    const isAsked = alone ? wall === alone : !isByHand(wall, "line") && areParallel(wall, shift.from);
    const shadows = isAsked ? shadowOn(wall, shift.from, ON_WALL).map((span) => snapSpan(wall, span)) : [];
    const whole = { from: 0, to: lengthOf(wall) };
    const left = without([whole], shadows).filter(longerThan(SHORTEST_REST));
    cut.rest.push(...left.map((span) => ({ ...wall, ...partOfLine(wall, span) })));
    for (const from of shadows.map((span) => partOfLine(wall, span))) {
      const to = { start: shiftSpot(from.start, shift), end: shiftSpot(from.end, shift) };
      cut.moved.push({ from, to, carry: (spot) => shiftSpot(spot, shift), wall: { ...wall, ...to } });
    }
  }
  return { ...cut, moved: cut.moved.filter(({ from }) => distance(from.start, from.end) > SHORTEST_REST) };
}
