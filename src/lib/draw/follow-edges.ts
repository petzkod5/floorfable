import { signedArea } from "../house/cut.ts";
import { itemAt } from "../item-at.ts";
import { clamp, distance, edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { isBetweenRooms } from "./between-rooms.ts";
import { followRooms } from "./by-hand.ts";
import type { DrawnRoom, DrawnWall, Sketch } from "./sketch.ts";
import { alongLine, areParallel, lengthOf, longerThan, partOfLine, shadowOn, spotAlong, without } from "./spans.ts";
import type { Span } from "./spans.ts";

export type EdgeLink = { before: Segment; after: Segment };
type OldWall = { span: Span; wall: DrawnWall };

const ON_WALL = 0.3;
const AT_END = 0.35;
const SHORTEST_GAP = 0.2;

export function matchEdges(before: Spot[], after: Spot[]): number[][] | undefined {
  if (before.length !== after.length || signedArea(before) * signedArea(after) < 0) {
    return undefined;
  }
  const turns = before.map((_, turn) => after.map((_corner, index) => (index + turn) % before.length));
  const farness = (turn: number[]): number =>
    turn.reduce((sum, old, index) => sum + distance(itemAt(before, old), itemAt(after, index)), 0);
  const [nearest] = turns.toSorted((first, second) => farness(first) - farness(second));
  return nearest?.map((old) => [old]);
}

export function linksBetween(before: DrawnRoom, after: DrawnRoom, was: number[][]): EdgeLink[] {
  const old = edgesOf(before.corners);
  return edgesOf(after.corners).flatMap((edge, index) =>
    (was[index] ?? []).map((from) => ({ before: itemAt(old, from), after: edge })),
  );
}

export function openAlong(link: EdgeLink, before: Pick<Sketch, "walls" | "rooms">, after: DrawnRoom[]): Span[] {
  const whole = { from: 0, to: lengthOf(link.before) };
  const walled = before.walls.flatMap((wall) => shadowOn(link.before, wall, ON_WALL));
  return without([whole], walled)
    .filter(longerThan(SHORTEST_GAP))
    .filter((span) => {
      const wasInside = isBetweenRooms(partOfLine(link.before, span), 0, before.rooms);
      return !wasInside || isBetweenRooms(partOfLine(link.after, spanOnto(link, span)), 0, after);
    })
    .map((span) => spanOnto(link, span));
}

export function wallsAlong(link: EdgeLink, walls: DrawnWall[]): OldWall[] {
  return areParallel(link.before, link.after)
    ? walls.flatMap((wall) =>
        shadowOn(link.before, wall, ON_WALL).map((span) => ({ span: spanOnto(link, span), wall: followRooms(wall) })),
      )
    : [];
}

function spanOnto({ before, after }: EdgeLink, { from, to }: Span): Span {
  const length = lengthOf(after);
  const onto = (along: number): number => clamp(alongLine(after, spotAlong(before, along)), 0, length);
  return {
    from: from < AT_END ? 0 : onto(from),
    to: to > lengthOf(before) - AT_END ? length : onto(to),
  };
}
