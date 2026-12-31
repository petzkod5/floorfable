import { distance, edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { isIndoors } from "./between-rooms.ts";
import type { DrawnRoom, DrawnWall } from "./sketch.ts";
import { alongLine, lengthOf, longerThan, partOfLine, shadowOn } from "./spans.ts";
import { reachLine } from "./wall-run.ts";
import type { Shift } from "./wall-run.ts";
import { NEAR } from "./wall-stretches.ts";

type Stretched = { walls: DrawnWall[]; stretched: DrawnWall[]; isGone: boolean };
type Pull = { wall: DrawnWall; self: DrawnWall; end: "start" | "end"; to: Spot };
type Around = { shift: Shift; walls: DrawnWall[]; edges: Segment[] };

const BESIDE = 0.3;
const SHORTEST = 0.1;

export function stretchWalls(walls: DrawnWall[], shift: Shift, rooms: DrawnRoom[]): Stretched {
  const edges = rooms.filter((room) => isIndoors(room)).flatMap(({ corners }) => edgesOf(corners));
  const around = { shift, walls, edges };
  const stretched: DrawnWall[] = [];
  let isGone = false;
  const others = walls.flatMap((wall) => {
    let next = wall;
    for (const end of ["start", "end"] as const) {
      const to = reachLine(wall, wall[end], shift);
      next = to ? pull({ wall: next, self: wall, end, to }, around) : next;
    }
    isGone ||= next !== wall && (lengthOf(next) < SHORTEST || alongLine(wall, next.end) < alongLine(wall, next.start));
    if (next === wall || isBesideEdge(wall, edges)) {
      return [next];
    }
    stretched.push(next);
    return [];
  });
  return { walls: others, stretched, isGone };
}

function pull({ wall, self, end, to }: Pull, { shift, walls, edges }: Around): DrawnWall {
  const [tip, foot] = end === "start" ? [wall.start, wall.end] : [wall.end, wall.start];
  const inward = { start: tip, end: foot };
  const isLonger = alongLine(inward, to) < 0;
  const others = walls.filter((other) => other !== self);
  const isKept = isLonger
    ? others.some((other) => shadowOn({ start: tip, end: to }, other, BESIDE).length > 0)
    : isBesideEdge(partOfLine(inward, { from: 0, to: Math.min(NEAR * 2, lengthOf(wall)) }), edges) ||
      (isAtEnd(tip, shift) && others.some((other) => endsAt(other, tip)));
  return isKept ? wall : { ...wall, [end]: to };
}

function isBesideEdge(line: Segment, edges: Segment[]): boolean {
  return edges.some((edge) => shadowOn(line, edge, BESIDE).some(longerThan(Math.min(NEAR, lengthOf(line) / 2))));
}

function isAtEnd(spot: Spot, { from }: Shift): boolean {
  const along = alongLine(from, spot);
  return along < NEAR || along > lengthOf(from) - NEAR;
}

function endsAt({ start, end }: Segment, spot: Spot): boolean {
  return [start, end].some((one) => distance(one, spot) < NEAR);
}
