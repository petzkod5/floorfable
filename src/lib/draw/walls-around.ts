import { edgesOf, middleOf } from "../plan/geometry.ts";
import type { Segment } from "../plan/geometry.ts";
import { isBetweenRooms, isIndoors } from "./between-rooms.ts";
import { followRooms, isByHand } from "./by-hand.ts";
import { linksBetween, openAlong, wallsAlong } from "./follow-edges.ts";
import type { EdgeLink } from "./follow-edges.ts";
import { joinInLine } from "./join-in-line.ts";
import type { DrawnRoom, DrawnWall, Sketch } from "./sketch.ts";
import { besideLine, lengthOf, longerThan, overlapOf, partOfLine, shadowOn, without } from "./spans.ts";
import type { Span } from "./spans.ts";

export type NextRoom = { from: number | null; alsoFrom?: number; room: DrawnRoom; was?: number[][] };
export type NextWalls = { standing: DrawnWall[]; placed: DrawnWall[] };
type Edge = Segment & { reach: number; links: EdgeLink[] };
type Known = { before: Sketch; after: DrawnRoom[]; left: Edge[] };

const ON_WALL = 0.3;
const IN_SIGHT = 0.36;
const ON_NEW_LINE = 0.05;
const BESIDE_NEW_LINE = 0.2;
const SAME_LINE = 0.02;
const CLEARLY_NEARER = 0.1;
const SHORTEST = 0.2;
const SHORTEST_NEW = 0.05;
export const USUAL_THICKNESS = { outside: 0.2, inside: 0.12 };

export function wallsAround(before: Sketch, next: NextRoom[], parts?: NextWalls): DrawnWall[] {
  const { rooms } = before;
  const { standing, placed } = parts ?? { standing: before.walls, placed: [] };
  const after = next.map(({ room }) => room);
  const left = edgesAround(rooms.filter((room) => !after.includes(room)));
  const drawn = next.filter(({ room }) => !rooms.includes(room)).flatMap((room) => edgesOfNext(room, before));
  const kept = edgesAround(after.filter((room) => rooms.includes(room)));
  const moved = drawn.map((edge) => ({ ...edge, reach: reachOf(edge, left) }));
  const inUse = standing.flatMap((wall) => stretchesInUse(wall, left, { edges: [...kept, ...moved], walls: standing }));
  const settled = [...inUse, ...placed].flatMap((wall) => settleBeside(wall, moved, kept));
  const all = addMissing(settled, moved, { before, after, left });
  const touched = [...left, ...drawn];
  const isTouched = (wall: DrawnWall): boolean =>
    !isByHand(wall, "line") && touched.some((edge) => shadowOn(wall, edge, IN_SIGHT).length > 0);
  const others = all.filter((wall) => !isTouched(wall));
  const sorted = all.filter((wall) => isTouched(wall)).flatMap((wall) => sortAgain(wall, before.rooms, after));
  return [...others, ...joinInLine(sorted)];
}

export function isFrom({ from, alsoFrom }: NextRoom, room: number): boolean {
  return from === room || alsoFrom === room;
}

function edgesOfNext({ from, room, was }: NextRoom, { rooms }: Sketch): Edge[] {
  const old = rooms[from ?? -1];
  const links = old && was ? linksBetween(old, room, was) : [];
  return edgesAround([room]).map((edge) => ({
    ...edge,
    links: links.filter(({ after }) => after.start === edge.start && after.end === edge.end),
  }));
}

function edgesAround(rooms: DrawnRoom[]): Edge[] {
  return rooms
    .filter((room) => isIndoors(room))
    .flatMap(({ corners }) => edgesOf(corners).map((edge) => ({ ...edge, reach: ON_WALL, links: [] })));
}

function reachOf(edge: Edge, left: Edge[]): number {
  if (isAmong(edge, left)) {
    return ON_WALL;
  }
  return edge.links.length > 0 ? SAME_LINE : ON_NEW_LINE;
}

function isAmong(edge: Segment, others: Segment[]): boolean {
  return others.some((other) => shadowOn(edge, other, SAME_LINE).length > 0);
}

function stretchesInUse(wall: DrawnWall, left: Edge[], now: { edges: Edge[]; walls: DrawnWall[] }): DrawnWall[] {
  if (isByHand(wall, "line")) {
    return [wall];
  }
  const used = now.edges.flatMap((edge) => spansUsedBy(edge, wall, now.walls));
  const vacated = left.flatMap((edge) => without(shadowOn(wall, edge, edge.reach), used));
  const gone = vacated.filter(longerThan(SHORTEST));
  const whole = { from: 0, to: lengthOf(wall) };
  return gone.length === 0
    ? [wall]
    : without([whole], gone)
        .filter(longerThan(SHORTEST))
        .map((span) => ({ ...wall, ...partOfLine(wall, span) }));
}

function spansUsedBy(edge: Edge, wall: DrawnWall, walls: DrawnWall[]): Span[] {
  const spans = shadowOn(wall, edge, edge.reach);
  const gapTo = (other: Segment): number => Math.abs(besideLine(edge, middleOf(other)));
  const nearer = spans.length > 0 ? walls.filter((other) => gapTo(other) < gapTo(wall) - CLEARLY_NEARER) : [];
  return without(
    spans,
    nearer.flatMap((other) => shadowOn(wall, other, ON_WALL)),
  );
}

export function settleBeside(wall: DrawnWall, near: Segment[], exact: Segment[]): DrawnWall[] {
  if (!isByHand(wall, "line")) {
    return [wall];
  }
  const beside = [
    ...near.flatMap((edge) => shadowOn(wall, edge, BESIDE_NEW_LINE)),
    ...exact.flatMap((edge) => shadowOn(wall, edge, ON_NEW_LINE)),
  ].filter(longerThan(SHORTEST));
  const free = without([{ from: 0, to: lengthOf(wall) }], beside).filter(longerThan(SHORTEST_NEW));
  const taken = without([{ from: 0, to: lengthOf(wall) }], free).filter(longerThan(SHORTEST_NEW));
  return [
    ...free.map((span) => ({ ...wall, ...partOfLine(wall, span) })),
    ...taken.map((span) => followRooms({ ...wall, ...partOfLine(wall, span) })),
  ];
}

function addMissing(settled: DrawnWall[], edges: Edge[], { before, after, left }: Known): DrawnWall[] {
  const walls = [...settled];
  for (const edge of edges) {
    const reach = Math.max(edge.reach, BESIDE_NEW_LINE);
    const covered = walls.flatMap((wall) => shadowOn(edge, wall, reach));
    const leftOpen = left.flatMap((old) => shadowOn(edge, old, SAME_LINE));
    const stillOpen = edge.links.flatMap((link) => openAlong(link, before, after));
    const missing = without([{ from: 0, to: lengthOf(edge) }], [...covered, ...leftOpen, ...stillOpen]);
    walls.push(...newWalls(edge, missing.filter(longerThan(SHORTEST_NEW)), { before, after }));
  }
  return walls;
}

function newWalls(edge: Edge, missing: Span[], { before, after }: Omit<Known, "left">): DrawnWall[] {
  const walls: DrawnWall[] = [];
  let left = missing;
  for (const { span, wall } of edge.links.flatMap((link) => wallsAlong(link, before.walls))) {
    const like = left.flatMap((one) => overlapOf(one, span)).filter(longerThan(SHORTEST_NEW));
    walls.push(...like.map((one) => ({ ...wall, ...partOfLine(edge, one) })));
    left = without(left, like);
  }
  const usual = { thickness: USUAL_THICKNESS.outside, exterior: true };
  const others = left.filter(longerThan(SHORTEST_NEW)).map((span) => ({ ...partOfLine(edge, span), ...usual }));
  return [...walls, ...others.flatMap((wall) => cutAtRooms(wall, after).map((part) => sortOne(part, after)))];
}

function sortAgain(wall: DrawnWall, before: DrawnRoom[], after: DrawnRoom[]): DrawnWall[] {
  return cutAtRooms(wall, after).map((part) => {
    const isStillBetween = [before, after].every((rooms) => isBetweenRooms(part, part.thickness, rooms));
    return part.exterior && isStillBetween ? part : sortOne(part, after);
  });
}

function cutAtRooms(wall: DrawnWall, rooms: DrawnRoom[]): DrawnWall[] {
  const length = lengthOf(wall);
  const cuts = edgesAround(rooms)
    .flatMap((edge) => shadowOn(wall, edge, IN_SIGHT))
    .flatMap(({ from, to }) => [from, to])
    .filter((at) => at > SHORTEST && at < length - SHORTEST)
    .toSorted((first, second) => first - second)
    .filter((at, index, all) => index === 0 || at - (all[index - 1] ?? 0) > SHORTEST_NEW);
  const starts = [0, ...cuts];
  return starts.map((from, index) => ({ ...wall, ...partOfLine(wall, { from, to: cuts[index] ?? length }) }));
}

export function sortOne(wall: DrawnWall, rooms: DrawnRoom[]): DrawnWall {
  const isOutside = isByHand(wall, "side") ? wall.exterior : !isBetweenRooms(wall, wall.thickness, rooms);
  const isAsBefore = isOutside === wall.exterior || isByHand(wall, "thickness");
  const usual = isOutside ? USUAL_THICKNESS.outside : USUAL_THICKNESS.inside;
  return { ...wall, exterior: isOutside, thickness: isAsBefore ? wall.thickness : usual };
}

export function isOnEdge(line: Segment, edge: Segment): boolean {
  return shadowOn(edge, line, ON_WALL).length > 0 && Math.abs(besideLine(edge, line.start)) <= ON_WALL;
}
