import { itemAt } from "../item-at.ts";
import { clamp, distance, spotBetween } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { layOutTurns } from "../plan/lay-out-turns.ts";
import type { Plan } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { lengthOf } from "../plan/trace-stairs.ts";
import { directionFrom } from "./ramps.ts";
import type { Leg } from "./ramps.ts";

type Match = { up: Leg; down: Leg; gap: number };

const SAME_END = 1.2;
const SAME_STAIR = 0.5;
const LOOK_STEP = 0.1;
const STRAIGHT = 0.98;

export function pathsUp({ stairs }: Plan, way: "up" | "down"): Leg[] {
  return stairs
    .filter((stair) => stair.way === way)
    .map(({ path, width }) => ({ path: way === "up" ? path : path.toReversed(), width }));
}

export function joinStairs(ups: Leg[], downs: Leg[]): Leg[] {
  const matches = ups
    .flatMap((up) => downs.filter((down) => isSameStair(up, down)).map((down) => matchOf(up, down)))
    .toSorted((first, second) => first.gap - second.gap);
  const used = new Set<Leg>();
  const joined: Leg[] = [];
  for (const { up, down } of matches) {
    if (!used.has(up) && !used.has(down)) {
      used.add(up).add(down);
      joined.push(join(up, down));
    }
  }
  const alone = [...ups, ...downs].filter((leg) => !used.has(leg));
  for (const leg of alone) {
    if (joined.every(({ path }) => distance(bottomOf(path), bottomOf(leg.path)) > SAME_END)) {
      joined.push(carryOn(leg, joined));
    }
  }
  return joined.map((leg) => ({ ...leg, path: layOutTurns(leg.path) }));
}

function matchOf(up: Leg, down: Leg): Match {
  return { up, down, gap: distance(bottomOf(up.path), bottomOf(down.path)) };
}

function isSameStair(up: Leg, down: Leg): boolean {
  const [shorter, longer] = lengthOf(up.path) < lengthOf(down.path) ? [up, down] : [down, up];
  return (
    distance(bottomOf(up.path), bottomOf(down.path)) < SAME_END ||
    distance(topOf(up.path), bottomOf(down.path)) < SAME_END ||
    shareWithin(shorter, longer) >= SAME_STAIR
  );
}

function shareWithin(leg: Leg, other: Leg): number {
  const spots = spotsAlong(leg.path);
  return spots.filter((spot) => distanceToPath(spot, other.path) < other.width / 2).length / spots.length;
}

function join(up: Leg, down: Leg): Leg {
  const width = Math.max(up.width, down.width);
  const [shorter, longer] = lengthOf(up.path) < lengthOf(down.path) ? [up, down] : [down, up];
  const middle = [...up.path, ...down.path];
  if (isStraight(middle) && !turnsBack(up.path, down.path)) {
    return { path: [bottomOf(up.path), onLine(topOf(down.path), up.path)], width };
  }
  if (shareWithin(shorter, longer) < SAME_STAIR) {
    return { path: turnBetween(up.path, down.path), width };
  }
  return longer === down
    ? { path: [onLine(bottomOf(up.path), down.path.slice(0, 2)), ...down.path.slice(1)], width }
    : { path: [...up.path.slice(0, -1), onLine(topOf(down.path), up.path.slice(-2))], width };
}

function turnBetween(up: Spot[], down: Spot[]): Spot[] {
  if (goAgainst(up.slice(-2), down.slice(0, 2))) {
    return turnAround(up, down);
  }
  const corner = onLine(bottomOf(down), up.slice(-2));
  const meetsDown = distance(corner, onLine(corner, down.slice(0, 2))) < SAME_END;
  return meetsDown ? [...up.slice(0, -1), corner, ...down.slice(1)] : [...up, ...down];
}

function turnAround(up: Spot[], down: Spot[]): Spot[] {
  const [start, end] = [itemAt(up, -2), topOf(up)];
  const ahead = directionFrom(start, end);
  const next = onLine(bottomOf(down), [start, end]);
  const further = (next.x - end.x) * ahead.x + (next.z - end.z) * ahead.z;
  const turn = away(end, ahead, Math.max(further, 0));
  return [...up.slice(0, -1), turn, onLine(turn, down.slice(0, 2)), ...down.slice(1)];
}

function turnsBack(up: Spot[], down: Spot[]): boolean {
  const ahead = up.slice(0, 2);
  return [up, down].some((path) => path.slice(1).some((_, index) => goAgainst(ahead, path.slice(index, index + 2))));
}

function goAgainst(leg: Spot[], other: Spot[]): boolean {
  const way = directionFrom(itemAt(leg, 0), itemAt(leg, 1));
  const next = directionFrom(itemAt(other, 0), itemAt(other, 1));
  return way.x * next.x + way.z * next.z < -STRAIGHT;
}

function carryOn(leg: Leg, others: Leg[]): Leg {
  const top = topOf(leg.path);
  for (const { path, width } of others) {
    const segment = path
      .slice(1)
      .findIndex((end, index) => distanceToPath(top, [itemAt(path, index), end]) < width / 2);
    if (segment !== -1 && distance(top, topOf(path)) > SAME_END / 2) {
      const rest = path.slice(segment + 1);
      const meet = onLine(top, path.slice(segment, segment + 2));
      const isStraightOn = isStraight([...leg.path.slice(-2), itemAt(rest, 0)]);
      const joined = [...leg.path.slice(0, -1), ...(isStraightOn ? [] : [meet]), ...rest];
      return { ...leg, path: joined.filter((spot, index, all) => isApartFromLast(spot, index, all)) };
    }
  }
  return leg;
}

function isApartFromLast(spot: Spot, index: number, path: Spot[]): boolean {
  return index === 0 || distance(spot, itemAt(path, index - 1)) > SAME_END / 2;
}

function isStraight(path: Spot[]): boolean {
  const ahead = directionFrom(itemAt(path, 0), itemAt(path, 1));
  return path.slice(1).every((spot) => {
    const start = itemAt(path, 0);
    const length = distance(start, spot);
    const way = length < LOOK_STEP ? ahead : directionFrom(start, spot);
    return length < SAME_END || Math.abs(way.x * ahead.x + way.z * ahead.z) > STRAIGHT;
  });
}

function onLine(spot: Spot, line: Spot[]): Spot {
  const start = itemAt(line, 0);
  const along = directionFrom(start, itemAt(line, 1));
  const reach = (spot.x - start.x) * along.x + (spot.z - start.z) * along.z;
  return { x: start.x + along.x * reach, z: start.z + along.z * reach };
}

function distanceToPath(spot: Spot, path: Spot[]): number {
  return Math.min(
    ...path.slice(1).map((end, index) => {
      const start = itemAt(path, index);
      const length = Math.max(distance(start, end), LOOK_STEP);
      const along = ((spot.x - start.x) * (end.x - start.x) + (spot.z - start.z) * (end.z - start.z)) / length;
      return distance(spot, spotBetween(start, end, clamp(along / length, 0, 1)));
    }),
  );
}

function spotsAlong(path: Spot[]): Spot[] {
  return path.slice(1).flatMap((end, index) => {
    const start = itemAt(path, index);
    const steps = Math.ceil(distance(start, end) / LOOK_STEP);
    return Array.from({ length: steps + 1 }, (_, step) => spotBetween(start, end, step / Math.max(steps, 1)));
  });
}

function bottomOf(path: Spot[]): Spot {
  return itemAt(path, 0);
}

function topOf(path: Spot[]): Spot {
  return itemAt(path, -1);
}
