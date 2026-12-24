import { itemAt } from "../item-at.ts";
import { clamp, distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan } from "../plan/model.ts";
import { pathsUp } from "./join-stairs.ts";

type Edge = { at: number; from: number; to: number };
type Edges = { across: Edge[]; down: Edge[]; tops: Spot[]; bottoms: Spot[] };

const SAME_LINE = 0.15;
const STAIR_WEIGHT = 6;
const STAIR_REACH = 1.5;
const MOST_CANDIDATES = 24;
const TIE_BREAK = 0.01;

export function findShift(lower: Plan, upper: Plan): Spot {
  const below = edgesOf(lower, "up");
  const above = edgesOf(upper, "down");
  const candidatesAcross = candidates(below.down, above.down);
  const candidatesDown = candidates(below.across, above.across);
  let best = { x: 0, z: 0 };
  let bestScore = -Infinity;
  for (const x of candidatesAcross) {
    for (const z of candidatesDown) {
      const score = scoreOf(below, above, { x, z });
      if (score > bestScore) {
        best = { x, z };
        bestScore = score;
      }
    }
  }
  return best;
}

function edgesOf(plan: Plan, way: "up" | "down"): Edges {
  const edges: Edges = { across: [], down: [], tops: [], bottoms: [] };
  for (const { start, end } of plan.walls.filter(({ exterior }) => exterior)) {
    if (start.z === end.z) {
      edges.across.push({ at: start.z, from: Math.min(start.x, end.x), to: Math.max(start.x, end.x) });
    } else if (start.x === end.x) {
      edges.down.push({ at: start.x, from: Math.min(start.z, end.z), to: Math.max(start.z, end.z) });
    }
  }
  for (const { path } of pathsUp(plan, way)) {
    edges.bottoms.push(itemAt(path, 0));
    edges.tops.push(itemAt(path, -1));
  }
  return edges;
}

function candidates(below: Edge[], above: Edge[]): number[] {
  const weights = new Map<number, number>([[0, TIE_BREAK]]);
  for (const lower of below) {
    for (const upper of above) {
      const shift = Math.round((lower.at - upper.at) * 100) / 100;
      const shared = Math.min(lower.to - lower.from, upper.to - upper.from);
      weights.set(shift, (weights.get(shift) ?? 0) + shared);
    }
  }
  return [...weights]
    .toSorted(([, first], [, second]) => second - first)
    .slice(0, MOST_CANDIDATES)
    .map(([shift]) => shift);
}

function scoreOf(below: Edges, above: Edges, shift: Spot): number {
  const walls =
    sharedLength(below.across, above.across, { along: shift.x, aside: shift.z }) +
    sharedLength(below.down, above.down, { along: shift.z, aside: shift.x });
  const stairs = meetings(below.bottoms, above.bottoms, shift) + meetings(below.tops, above.tops, shift);
  return walls + stairs * STAIR_WEIGHT - Math.hypot(shift.x, shift.z) * TIE_BREAK;
}

function sharedLength(below: Edge[], above: Edge[], { along, aside }: { along: number; aside: number }): number {
  let shared = 0;
  for (const upper of above) {
    const lengths = below
      .filter(({ at }) => Math.abs(upper.at + aside - at) < SAME_LINE)
      .map(({ from, to }) => Math.min(to, upper.to + along) - Math.max(from, upper.from + along));
    shared += Math.max(0, ...lengths);
  }
  return shared;
}

function meetings(below: Spot[], above: Spot[], shift: Spot): number {
  return above
    .map(({ x, z }) => ({ x: x + shift.x, z: z + shift.z }))
    .map((spot) => Math.min(...below.map((other) => distance(spot, other))))
    .reduce((sum, gap) => sum + clamp(1 - gap / STAIR_REACH, 0, 1), 0);
}
