import { edgesOf, isInside } from "../plan/geometry.ts";
import type { Segment } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { joinInLine } from "./join-in-line.ts";
import type { DrawnRoom, DrawnWall, Sketch } from "./sketch.ts";
import { besideLine, lengthOf, longerThan, partOfLine, shadowOn, spotAlong, without } from "./spans.ts";
import type { Span } from "./spans.ts";

export type NextRoom = { from: number | null; alsoFrom?: number; room: DrawnRoom };
type Edge = Segment & { reach: number };

const ON_WALL = 0.3;
const ON_NEW_LINE = 0.05;
const BESIDE_NEW_LINE = 0.2;
const SAME_LINE = 0.02;
const SHORTEST = 0.2;
const SHORTEST_NEW = 0.05;
const LOOK_DISTANCE = 0.25;
const THICKNESS = { outside: 0.2, inside: 0.12 };

export function wallsAround({ walls, rooms }: Sketch, next: NextRoom[]): DrawnWall[] {
  const after = next.map(({ room }) => room);
  const left = edgesAround(rooms.filter((room) => !after.includes(room)));
  const drawn = edgesAround(after.filter((room) => !rooms.includes(room)));
  const kept = edgesAround(after.filter((room) => rooms.includes(room)));
  const moved = drawn.map((edge) => ({ ...edge, reach: isAmong(edge, left) ? ON_WALL : ON_NEW_LINE }));
  const standing = walls.flatMap((wall) => stretchesInUse(wall, left, [...kept, ...moved]));
  const touched = [...left, ...drawn];
  const all = addMissing(standing, moved, left);
  const isTouched = (wall: DrawnWall): boolean => touched.some((edge) => shadowOn(wall, edge, ON_WALL).length > 0);
  const others = all.filter((wall) => !isTouched(wall));
  const sorted = all.filter((wall) => isTouched(wall)).flatMap((wall) => sortOutside(wall, after));
  return [...others, ...joinInLine(sorted)];
}

export function isFrom({ from, alsoFrom }: NextRoom, room: number): boolean {
  return from === room || alsoFrom === room;
}

function edgesAround(rooms: DrawnRoom[]): Edge[] {
  return rooms
    .filter((room) => isIndoors(room))
    .flatMap(({ corners }) => edgesOf(corners).map((edge) => ({ ...edge, reach: ON_WALL })));
}

function isIndoors({ kind }: DrawnRoom): boolean {
  return kind !== "outdoor";
}

function isAmong(edge: Segment, others: Segment[]): boolean {
  return others.some((other) => shadowOn(edge, other, SAME_LINE).length > 0);
}

function stretchesInUse(wall: DrawnWall, left: Edge[], used: Edge[]): DrawnWall[] {
  const shadows = (edges: Edge[]): Span[] => edges.flatMap((edge) => shadowOn(wall, edge, edge.reach));
  const vacated = shadows(left).flatMap((span) => without([span], shadows(used)));
  const gone = vacated.filter(longerThan(SHORTEST));
  const whole = { from: 0, to: lengthOf(wall) };
  return gone.length === 0
    ? [wall]
    : without([whole], gone)
        .filter(longerThan(SHORTEST))
        .map((span) => ({ ...wall, ...partOfLine(wall, span) }));
}

function addMissing(standing: DrawnWall[], edges: Edge[], left: Edge[]): DrawnWall[] {
  const walls = [...standing];
  for (const edge of edges) {
    const reach = Math.max(edge.reach, BESIDE_NEW_LINE);
    const covered = walls.flatMap((wall) => shadowOn(edge, wall, reach));
    const leftOpen = left.flatMap((old) => shadowOn(edge, old, SAME_LINE));
    const missing = without([{ from: 0, to: lengthOf(edge) }], [...covered, ...leftOpen]).filter(
      longerThan(SHORTEST_NEW),
    );
    walls.push(...missing.map((span) => ({ ...partOfLine(edge, span), thickness: THICKNESS.outside, exterior: true })));
  }
  return walls;
}

function sortOutside(wall: DrawnWall, rooms: DrawnRoom[]): DrawnWall[] {
  const indoors = rooms.filter((room) => isIndoors(room));
  const length = lengthOf(wall);
  const cuts = edgesAround(indoors)
    .flatMap((edge) => shadowOn(wall, edge, edge.reach))
    .flatMap(({ from, to }) => [from, to])
    .filter((at) => at > SHORTEST && at < length - SHORTEST)
    .toSorted((first, second) => first - second)
    .filter((at, index, all) => index === 0 || at - (all[index - 1] ?? 0) > SHORTEST_NEW);
  const starts = [0, ...cuts];
  return starts.map((from, index) => {
    const part = partOfLine(wall, { from, to: cuts[index] ?? length });
    const exterior = !isBetweenRooms(part, wall.thickness, indoors);
    const usual = exterior ? THICKNESS.outside : THICKNESS.inside;
    return { ...part, exterior, thickness: exterior === wall.exterior ? wall.thickness : usual };
  });
}

function isBetweenRooms(part: Segment, thickness: number, indoors: DrawnRoom[]): boolean {
  const middle = spotAlong(part, lengthOf(part) / 2);
  const across = {
    x: -(part.end.z - part.start.z) / lengthOf(part),
    z: (part.end.x - part.start.x) / lengthOf(part),
  };
  return [1, -1].every((side) => {
    const spot = away(middle, across, side * (thickness / 2 + LOOK_DISTANCE));
    return indoors.some(({ corners }) => isInside(spot, corners));
  });
}

export function isOnEdge(line: Segment, edge: Segment): boolean {
  return shadowOn(edge, line, ON_WALL).length > 0 && Math.abs(besideLine(edge, line.start)) <= ON_WALL;
}
