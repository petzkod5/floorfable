import { itemAt } from "../item-at.ts";
import type { Box } from "../plan/box.ts";
import { clamp, distance, inFrame, spotBetween } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { blockFaces } from "./faces.ts";
import type { Face, Heights } from "./faces.ts";

export type Ramp = { box: Box; low: number; high: number };
export type Leg = { path: Spot[]; width: number };
type Flight = { start: Spot; end: Spot; run: number };

const RISER = 0.18;
const TREAD = 0.06;
const LANDING = 0.2;
const SHORTEST_RUN = 0.05;
const WIDEST_WELL = 0.6;
const TURNS_BACK = -0.9;

export function rampsAlong({ path, width }: Leg, { bottom, top }: Heights): Ramp[] {
  const flights = flightsOf(path, width);
  const total = flights.reduce((sum, { run }) => sum + run, 0);
  const ramps: Ramp[] = [];
  let low = bottom;
  for (const [index, { start, end, run }] of flights.entries()) {
    const high = low + ((top - bottom) * run) / total;
    const along = directionFrom(itemAt(path, index), itemAt(path, index + 1));
    if (run > 0) {
      ramps.push({ box: { at: spotBetween(start, end, 0.5), along, width: run, depth: width }, low, high });
    }
    if (index < flights.length - 1 && !crossesLanding(path, index, width)) {
      ramps.push({ box: landingAfter({ path, width }, index, along), low: high, high });
    }
    low = high;
  }
  return ramps;
}

function landingAfter({ path, width }: Leg, index: number, along: Spot): Box {
  const turn = itemAt(path, index + 1);
  if (!crossesLanding(path, index + 1, width)) {
    return { at: turn, along, width, depth: width };
  }
  const other = itemAt(path, index + 2);
  return { at: spotBetween(turn, other, 0.5), along, width, depth: distance(turn, other) + width };
}

function crossesLanding(path: Spot[], index: number, width: number): boolean {
  const [before, start, end, after] = path.slice(Math.max(index - 1, 0), index + 3);
  if (index === 0 || !before || !start || !end || !after) {
    return false;
  }
  const isShort = distance(start, end) - width < WIDEST_WELL;
  return isShort && turnsBack(directionFrom(before, start), directionFrom(end, after));
}

export function turnIn({ path, width }: Leg): number | null {
  const turn = path.findIndex((_, index) => crossesLanding(path, index, width));
  return turn === -1 ? null : turn;
}

export function isLanding({ low, high }: Ramp): boolean {
  return low === high;
}

export function isHalfLanding(ramps: Ramp[], index: number): boolean {
  const [before, landing, after] = [ramps[index - 1], ramps[index], ramps[index + 1]];
  const isBetween = before !== undefined && landing !== undefined && after !== undefined;
  return isBetween && isLanding(landing) && turnsBack(before.box.along, after.box.along);
}

function turnsBack(way: Spot, next: Spot): boolean {
  return way.x * next.x + way.z * next.z < TURNS_BACK;
}

export function heightOn({ box, low, high }: Ramp, spot: Spot): number | null {
  const { x: ahead, z: aside } = inFrame(spot, box.at, box.along);
  if (Math.abs(ahead) > box.width / 2 || Math.abs(aside) > box.depth / 2) {
    return null;
  }
  return low + (high - low) * clamp(ahead / box.width + 0.5, 0, 1);
}

export function treadsOf(ramp: Ramp): Ramp[] {
  const { box, low, high } = ramp;
  if (high === low) {
    return [ramp];
  }
  const count = Math.max(1, Math.round((high - low) / RISER));
  const riser = (high - low) / count;
  return Array.from({ length: count }, (_, index) => {
    const tread = partOf(box, index / count, (index + 1) / count);
    return { box: tread, low: low + riser * index, high: low + riser * (index + 1) };
  });
}

export function stepFaces(ramps: Ramp[], highest = Infinity): Face[] {
  return ramps
    .flatMap((ramp) => treadsOf(ramp))
    .filter(({ high }) => high <= highest)
    .flatMap(({ box, low, high }) => blockFaces(box, { bottom: low - (low === high ? LANDING : TREAD), top: high }));
}

export function partOf(box: Box, from: number, to: number): Box {
  const middle = ((from + to) / 2 - 0.5) * box.width;
  const at = { x: box.at.x + box.along.x * middle, z: box.at.z + box.along.z * middle };
  return { ...box, at, width: box.width * (to - from) };
}

export function directionFrom(start: Spot, end: Spot): Spot {
  const length = distance(start, end);
  return { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
}

function flightsOf(path: Spot[], width: number): Flight[] {
  const last = path.length - 2;
  const flights = path.slice(1).map((end, index) => {
    const start = itemAt(path, index);
    const length = distance(start, end);
    const from = index === 0 ? 0 : width / 2;
    const to = index === last ? length : length - width / 2;
    const run = to - from > SHORTEST_RUN && !crossesLanding(path, index, width) ? to - from : 0;
    return { start: spotBetween(start, end, from / length), end: spotBetween(start, end, to / length), run };
  });
  const hasRun = flights.some(({ run }) => run > 0);
  return hasRun ? flights : [{ start: itemAt(path, 0), end: itemAt(path, 1), run: 1 }];
}
