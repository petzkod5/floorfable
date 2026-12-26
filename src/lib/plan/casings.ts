import { cornersOf, wallBox } from "./box.ts";
import type { Box } from "./box.ts";
import { spotBetween } from "./geometry.ts";
import type { Spot } from "./geometry.ts";
import type { Opening, Wall } from "./model.ts";
import { away } from "./path.ts";
import { DOOR_TOP, pointOnWall } from "./walls.ts";

export type Extent = { from: number; to: number; bottom: number; top: number };
export type FrameBar = Extent & { depth: number; aside?: number; turn?: number; tilt?: number };
export type CasingRoom = { outer: Span; inner: Span };
export type Span = { from: number; to: number };
type Edge = { outer: number; inner: number };

export const CASING = 0.07;
export const CASING_STANDS_OUT = 0.016;
export const INTO_OPENING = 0.012;
export const SILL_REACH = CASING + 0.02;
const NARROWEST = 0.03;
const NARROWEST_OPENING = 0.15;
const WIDEST_SLIT = 0.1;
const OVER_THE_TIP = 0.004;

export function roomForCasing(wall: Wall, opening: Opening, walls: Wall[], reach = CASING): CasingRoom | null {
  const crossings = walls.filter((other) => other !== wall).flatMap((other) => spanAcross(other, wall));
  const others = wall.openings.filter((other) => other !== opening);
  const end = edgeAt(opening.to, reach, {
    tip: wall.length + wall.extendEnd,
    neighbours: others.map(({ from }) => from),
    crossings,
  });
  const start = edgeAt(-opening.from, reach, {
    tip: wall.extendStart,
    neighbours: others.map(({ to }) => -to),
    crossings: crossings.map(({ from, to }) => ({ from: -to, to: -from })),
  });
  const room = { outer: { from: -start.outer, to: end.outer }, inner: { from: -start.inner, to: end.inner } };
  return room.inner.to - room.inner.from < NARROWEST_OPENING ? null : room;
}

export function casingAround({ outer, inner }: CasingRoom, bottom: number, depth: number): FrameBar[] {
  const top = DOOR_TOP - INTO_OPENING;
  return [
    { from: outer.from, to: inner.from, bottom, top, depth },
    { from: inner.to, to: outer.to, bottom, top, depth },
    { ...outer, bottom: top, top: DOOR_TOP + CASING, depth },
  ];
}

export function boxOfBar(wall: Wall, { from, to, depth, aside = 0, turn = 0 }: FrameBar): Box {
  const { along } = wallBox(wall);
  const middle = pointOnWall(wall, (from + to) / 2);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return {
    at: away(middle, { x: -along.z, z: along.x }, aside),
    along: { x: along.x * cos + along.z * sin, z: along.z * cos - along.x * sin },
    width: to - from,
    depth,
  };
}

export function spanAcross(other: Wall, wall: Wall, band: Span = bandOf(wall)): Span[] {
  const corners = cornersOf(wallBox(other)).map((corner) => fromWall(corner, wall));
  const inBand = cutAt(
    cutAt(corners, ({ z }) => z - band.from),
    ({ z }) => band.to - z,
  );
  const reached = inBand.map(({ x }) => x);
  return reached.length > 0 ? [{ from: Math.min(...reached), to: Math.max(...reached) }] : [];
}

function bandOf({ thickness }: Wall): Span {
  const reach = thickness / 2 + CASING_STANDS_OUT;
  return { from: -reach, to: reach };
}

function edgeAt(
  edge: number,
  reach: number,
  { tip, neighbours, crossings }: { tip: number; neighbours: number[]; crossings: Span[] },
): Edge {
  const near = crossings.filter(({ from, to }) => from < edge + reach && to > edge - WIDEST_SLIT);
  const outer = Math.min(
    edge + reach,
    tip + OVER_THE_TIP,
    ...neighbours.filter((neighbour) => neighbour >= edge).map((neighbour) => (edge + neighbour) / 2),
    ...near.map(({ from, to }) => Math.max(edge, (from + to) / 2)),
  );
  const inner = Math.min(edge - INTO_OPENING, outer - NARROWEST, ...near.map(({ from }) => from - NARROWEST));
  return { outer, inner };
}

function fromWall({ x, z }: Spot, { start, end, length }: Wall): Spot {
  const along = { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
  const [ahead, aside] = [x - start.x, z - start.z];
  return { x: ahead * along.x + aside * along.z, z: aside * along.x - ahead * along.z };
}

function cutAt(corners: Spot[], heightOf: (corner: Spot) => number): Spot[] {
  return corners.flatMap((start, index) => {
    const end = corners[(index + 1) % corners.length] ?? start;
    const [from, to] = [heightOf(start), heightOf(end)];
    const isCrossed = from > 0 !== to > 0;
    return [...(from > 0 ? [start] : []), ...(isCrossed ? [spotBetween(start, end, from / (from - to))] : [])];
  });
}
