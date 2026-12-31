import { wallBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { clamp, distance, inFrame, spotBetween } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import type { Opening, Wall } from "../plan/model.ts";
import { directionOf, distanceAlongWall, distanceToWall, goesOnAbove, heightsOf, pointOnWall } from "../plan/walls.ts";
import { withWalls } from "./even-walls.ts";
import { STOREY_HEIGHT } from "./level.ts";
import type { Level } from "./level.ts";

const PARALLEL = 0.98;
const BESIDE_WINDOW = 0.1;
const ON_THE_EDGE = 0.02;

export function hasRoomAbove(wall: Wall, opening: Opening, above: Wall[]): boolean {
  return above.some((other) => windowAbove(wall, opening, other) !== null);
}

export function reachUp(levels: Level[]): Level[] {
  return levels.map((level) => {
    const below = levels.find(({ storey }) => storey === level.storey - 1);
    const reaching = (below?.placed.walls ?? []).flatMap((wall) =>
      wall.openings.filter((opening) => goesOnAbove(opening)).map((opening) => ({ wall, opening })),
    );
    const walls = level.placed.walls.map((over) => {
      const fromBelow = reaching.flatMap(({ wall, opening }) => windowAbove(wall, opening, over) ?? []);
      return fromBelow.length > 0 ? { ...over, fromBelow } : over;
    });
    return withWalls(level, walls);
  });
}

export function gapsForWindows(walls: Wall[]): Box[] {
  return walls.flatMap((wall) => (wall.fromBelow ?? []).map((window) => wallBox(wall, window)));
}

export function besideGaps(edge: Segment, gaps: Box[]): Segment[] {
  let left = [edge];
  for (const gap of gaps) {
    left = left.flatMap((one) => outsideGap(one, gap));
  }
  return left;
}

function outsideGap(edge: Segment, { at, along, width, depth }: Box): Segment[] {
  const [start, end] = [inFrame(edge.start, at, along), inFrame(edge.end, at, along)];
  const isBeside = [start, end].every(({ z }) => Math.abs(z) < depth / 2 + ON_THE_EDGE);
  if (!isBeside || Math.abs(end.x - start.x) < ON_THE_EDGE) {
    return [edge];
  }
  const shareAt = (x: number): number => clamp((x - start.x) / (end.x - start.x), 0, 1);
  const [first, last] = [shareAt(-width / 2), shareAt(width / 2)].toSorted((one, other) => one - other);
  const spotAt = (share = 0): Spot => spotBetween(edge.start, edge.end, share);
  return [
    { start: edge.start, end: spotAt(first) },
    { start: spotAt(last), end: edge.end },
  ].filter((left) => distance(left.start, left.end) > ON_THE_EDGE);
}

function windowAbove(wall: Wall, opening: Opening, over: Wall): Opening | null {
  const ends = [opening.from, opening.to].map((along) => pointOnWall(wall, along));
  const reach = ends.map((spot) => distanceAlongWall(spot, over));
  const [from, to] = [Math.min(...reach), Math.max(...reach)];
  const [one, other] = [directionOf(wall), directionOf(over)];
  const isOver =
    Math.abs(one.x * other.x + one.z * other.z) > PARALLEL &&
    from > BESIDE_WINDOW &&
    to < over.length - BESIDE_WINDOW &&
    ends.every((spot) => distanceToWall(spot, over) < over.thickness / 2);
  const isFree = over.openings.every((own) => own.to < from - BESIDE_WINDOW || own.from > to + BESIDE_WINDOW);
  const { bottom, top } = heightsOf(opening);
  return isOver && isFree
    ? { kind: opening.kind, from, to, raised: { bottom: bottom - STOREY_HEIGHT, top: top - STOREY_HEIGHT } }
    : null;
}
