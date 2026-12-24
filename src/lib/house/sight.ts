import { cornersOf, wallBox } from "../plan/box.ts";
import { edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Slab } from "../plan/roof.ts";
import { forward } from "../plan/walk.ts";
import { solidStretches } from "../plan/walls.ts";
import type { Level } from "./level.ts";

export type Sightlines = { faces: Segment[]; home: Slab[] };
type Eye = Spot & { heading: number };
type Span = { from: number; to: number };

const STEP = Math.PI / 90;
const BESIDE_CORNER = 1e-4;
const SEAM = 0.02;
const PARALLEL = 1e-12;

export function sightlinesOf({ placed, cover }: Level): Sightlines {
  const faces = placed.walls.flatMap((wall) =>
    solidStretches(wall).flatMap((stretch) => edgesOf(cornersOf(wallBox(wall, stretch)))),
  );
  return { faces, home: cover };
}

export function seenArea(eye: Eye, width: number, { faces, home }: Sightlines): Spot[] {
  const ahead = forward(eye.heading);
  const isAhead = ({ x, z }: Spot): boolean => (x - eye.x) * ahead.x + (z - eye.z) * ahead.z > 0;
  const inFront = faces.filter(({ start, end }) => isAhead(start) || isAhead(end));
  const spans = turnsToLook(eye, width, inFront).map((turn) => {
    const way = forward(eye.heading + turn);
    const wall = Math.min(...inFront.map((face) => reachOf(eye, way, face)));
    const { from, to } = spanInside(eye, way, home);
    return { near: away(eye, way, Math.min(from, to, wall)), far: away(eye, way, Math.min(to, wall)) };
  });
  return [...spans.map(({ near }) => near), ...spans.map(({ far }) => far).toReversed()];
}

function turnsToLook({ x, z, heading }: Eye, width: number, faces: Segment[]): number[] {
  const corners = faces.flatMap(({ start }) => {
    const turn = shortest(Math.atan2(x - start.x, z - start.z) - heading);
    return [turn - BESIDE_CORNER, turn + BESIDE_CORNER];
  });
  const steps = Math.ceil(width / STEP);
  const even = Array.from({ length: steps + 1 }, (_, step) => (step / steps - 0.5) * width);
  return [...even, ...corners.filter((turn) => Math.abs(turn) < width / 2)].toSorted((first, second) => first - second);
}

function reachOf(eye: Spot, way: Spot, { start, end }: Segment): number {
  const along = { x: end.x - start.x, z: end.z - start.z };
  const cross = way.x * along.z - way.z * along.x;
  if (Math.abs(cross) < PARALLEL) {
    return Infinity;
  }
  const gap = { x: start.x - eye.x, z: start.z - eye.z };
  const reach = (gap.x * along.z - gap.z * along.x) / cross;
  const share = (gap.x * way.z - gap.z * way.x) / cross;
  return reach > 0 && share >= 0 && share <= 1 ? reach : Infinity;
}

function spanInside(eye: Spot, way: Spot, home: Slab[]): Span {
  const spans = home
    .map((slab) => spanAcross(eye, way, slab))
    .filter(({ from, to }) => to > from)
    .toSorted((first, second) => first.from - second.from);
  const [first = { from: 0, to: 0 }, ...others] = spans;
  let { to } = first;
  for (const next of others) {
    if (next.from > to + SEAM) {
      break;
    }
    to = Math.max(to, next.to);
  }
  return { from: first.from, to };
}

function spanAcross(eye: Spot, way: Spot, { x, z, width, depth }: Slab): Span {
  const across = spanBetween(x - eye.x, x + width - eye.x, way.x);
  const down = spanBetween(z - eye.z, z + depth - eye.z, way.z);
  return { from: Math.max(0, across.from, down.from), to: Math.min(across.to, down.to) };
}

function spanBetween(low: number, high: number, pace: number): Span {
  if (Math.abs(pace) < PARALLEL) {
    return low <= 0 && high >= 0 ? { from: -Infinity, to: Infinity } : { from: Infinity, to: -Infinity };
  }
  const [first, second] = [low / pace, high / pace];
  return { from: Math.min(first, second), to: Math.max(first, second) };
}

function shortest(turn: number): number {
  return turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2));
}
