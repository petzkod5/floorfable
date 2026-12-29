import { itemAt } from "../item-at.ts";
import type { Spot } from "./geometry.ts";
import { away } from "./path.ts";

const TURNS_BACK = 0.7;
const NARROWEST_LANES = 0.3;
const NEARLY_STRAIGHT = Math.sin((15 * Math.PI) / 180);

export function layOutTurns(path: Spot[]): Spot[] {
  return path.flatMap((spot, index) => {
    const isEnd = index === 0 || index === path.length - 1;
    return isEnd ? [spot] : twoCornersOf(itemAt(path, index - 1), spot, itemAt(path, index + 1));
  });
}

function twoCornersOf(before: Spot, turn: Spot, after: Spot): Spot[] {
  const back = wayFrom(turn, before);
  const on = wayFrom(turn, after);
  if (back.x * on.x + back.z * on.z < TURNS_BACK) {
    return [turn];
  }
  const lanes = straightened(wayFrom({ x: 0, z: 0 }, { x: back.x + on.x, z: back.z + on.z }));
  const across = { x: -lanes.z, z: lanes.x };
  const asideOf = ({ x, z }: Spot): number => (x - turn.x) * across.x + (z - turn.z) * across.z;
  const [first, second] = [asideOf(before), asideOf(after)];
  return Math.abs(first - second) < NARROWEST_LANES ? [turn] : [away(turn, across, first), away(turn, across, second)];
}

function straightened(way: Spot): Spot {
  if (Math.abs(way.x) < NEARLY_STRAIGHT) {
    return { x: 0, z: Math.sign(way.z) };
  }
  return Math.abs(way.z) < NEARLY_STRAIGHT ? { x: Math.sign(way.x), z: 0 } : way;
}

function wayFrom(from: Spot, to: Spot): Spot {
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  return { x: (to.x - from.x) / length, z: (to.z - from.z) / length };
}
