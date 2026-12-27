import { clamp, distance, edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { isByHand } from "./by-hand.ts";
import { drawRooms } from "./draw-rooms.ts";
import type { Drawn } from "./draw-rooms.ts";
import { liesOn, SHORTEST_WALL } from "./move-wall.ts";
import { rideAlong } from "./ride-along.ts";
import type { Ride } from "./ride-along.ts";
import type { DrawnRoom, DrawnWall, Sketch } from "./sketch.ts";
import { alongLine, areParallel, gapToLine, lengthOf, longerThan, partOfLine, spotAlong, without } from "./spans.ts";
import { edgesBeside, NEAR, stretchesOf } from "./wall-stretches.ts";
import type { Stretch } from "./wall-stretches.ts";
import type { NextRoom } from "./walls-around.ts";

type Node = { at: Spot; to: Spot; isShared: boolean };
type Turning = { node: Node; line: Segment; pivots: Spot[] };
type Turned = { wall: DrawnWall; ride: Ride | null };

const SHORTEST_REST = 0.1;

export function moveWallEnd(sketch: Sketch, stretch: Stretch, { end, to }: { end: Spot; to: Spot }): Drawn {
  const line = fromFixedEnd(stretch.line, end);
  const { node, others } = findNode(sketch, stretch, line, to);
  if (distance(line.start, node.to) < SHORTEST_WALL) {
    return { refusal: "The wall would have no length left there." };
  }
  const own = { ...stretch.wall, start: line.start, end: node.to };
  const turned = cutAtRooms(others, sketch.rooms, node).map((wall) => turnAt(wall, node));
  if (turned.some(({ wall }) => lengthOf(wall) < SHORTEST_REST)) {
    return { refusal: "A wall that meets it would have no length left." };
  }
  const standing = turned.filter(({ ride }) => ride === null).map(({ wall }) => wall);
  if (liesOn(own, standing)) {
    return { refusal: "There's already a wall there." };
  }
  const rides = [rideOn(line, own), ...turned.flatMap(({ ride }) => ride ?? [])];
  const pivots = rides.map(({ from }) => from.start);
  return drawRooms(
    sketch,
    sketch.rooms.map((room, from) => moveCorners(room, from, { node, line, pivots })),
    {
      standing,
      placed: [own, ...turned.filter(({ ride }) => ride !== null).map(({ wall }) => wall)],
      openings: sketch.openings.map((opening) => rideAlong(opening, rides)),
    },
  );
}

export function fromFixedEnd(line: Segment, end: Spot): Segment {
  return distance(line.start, end) < distance(line.end, end) ? { start: line.end, end: line.start } : line;
}

function findNode(
  { walls, rooms }: Sketch,
  { wall, line: whole }: Stretch,
  line: Segment,
  to: Spot,
): { node: Node; others: DrawnWall[] } {
  const at = line.end;
  const span = [alongLine(wall, whole.start), alongLine(wall, whole.end)];
  const rest = without([{ from: 0, to: lengthOf(wall) }], [{ from: Math.min(...span), to: Math.max(...span) }])
    .filter(longerThan(SHORTEST_REST))
    .map((one) => ({ ...wall, ...partOfLine(wall, one) }));
  const others = [...walls.filter((other) => other !== wall), ...rest];
  const crossed = others.find(
    (other) => !areParallel(other, line) && gapToLine(other, at) < NEAR && passes(others, other, at),
  );
  if (edgesBeside(line, rooms).length === 0) {
    return { node: { at, to, isShared: false }, others };
  }
  if (!rooms.some(({ corners }) => corners.some((corner) => distance(corner, at) < NEAR))) {
    return { node: { at, to: projectOn(line, to), isShared: false }, others };
  }
  return crossed
    ? { node: { at, to: within(crossed, to), isShared: false }, others }
    : { node: { at, to, isShared: true }, others };
}

function passes(walls: DrawnWall[], wall: DrawnWall, at: Spot): boolean {
  const arms = walls.filter((other) => areParallel(other, wall) && gapToLine(other, at) < NEAR);
  const reach = arms.flatMap(({ start, end }) => [start, end]).map((end) => alongLine(wall, end) - alongLine(wall, at));
  return Math.min(...reach) < -NEAR && Math.max(...reach) > NEAR;
}

function projectOn(line: Segment, spot: Spot): Spot {
  return spotAlong(line, alongLine(line, spot));
}

function within(line: Segment, spot: Spot): Spot {
  return spotAlong(line, clamp(alongLine(line, spot), 0, lengthOf(line)));
}

function cutAtRooms(walls: DrawnWall[], rooms: DrawnRoom[], { at, isShared }: Node): DrawnWall[] {
  return walls.flatMap((wall) => {
    const isTurned = isShared && [wall.start, wall.end].some((end) => distance(end, at) < NEAR);
    return isTurned && !isByHand(wall, "line")
      ? stretchesOf({ walls: [wall], rooms }).map(({ line }) => ({ ...wall, ...line }))
      : [wall];
  });
}

function turnAt(wall: DrawnWall, { at, to, isShared }: Node): Turned {
  const end = (["start", "end"] as const).find((one) => isShared && distance(wall[one], at) < NEAR);
  if (!end) {
    return { wall, ride: null };
  }
  const next = { ...wall, [end]: to };
  const fixed = end === "start" ? wall.end : wall.start;
  return { wall: next, ride: rideOn({ start: fixed, end: wall[end] }, { start: fixed, end: to }) };
}

function rideOn(from: Segment, to: Segment): Ride {
  return { from, to, carry: (spot) => spotAlong(to, alongLine(from, spot)) };
}

function moveCorners(room: DrawnRoom, from: number, { node, line, pivots }: Turning): NextRoom {
  const { at, to, isShared } = node;
  const by = { x: to.x - at.x, z: to.z - at.z };
  const isBeside = isShared || edgesBeside(line, [{ ...room, kind: "other" }]).length > 0;
  const outline = edgesOf(room.corners).flatMap((edge, index) => {
    const start = { spot: edge.start, was: [index] };
    const isFromNode = distance(edge.start, at) < NEAR;
    const isToNode = distance(edge.end, at) < NEAR;
    if (isFromNode || isToNode) {
      const bends = pivots.flatMap((pivot) => bendAt(edge, pivot)).map((spot) => ({ spot, was: [index] }));
      return [isFromNode ? { ...start, spot: away(edge.start, by, 1) } : start, ...bends.slice(0, 1)];
    }
    return isShared && gapToLine(edge, at) < NEAR ? [start, { spot: to, was: [index] }] : [start];
  });
  const isMoved = isBeside && outline.some(({ spot }, index) => spot !== room.corners[index]);
  return isMoved
    ? {
        from,
        room: { ...room, corners: outline.map(({ spot }) => spot) },
        was: outline.map(({ was }) => was),
      }
    : { from, room };
}

function bendAt(edge: Segment, pivot: Spot): Spot[] {
  const along = alongLine(edge, pivot);
  const isMidway = gapToLine(edge, pivot) < NEAR && along > NEAR && along < lengthOf(edge) - NEAR;
  return isMidway ? [spotAlong(edge, along)] : [];
}
