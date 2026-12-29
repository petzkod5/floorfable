import { optionToward } from "./action-wheel.ts";
import type { Push } from "./action-wheel.ts";

export type Spot = { option: number | null; part: number | null };

export const NOWHERE: Spot = { option: null, part: null };
export const FAN_SLICES = 12;
export const ITEM_REACH = 106;
export const FAN_REACH = 188;

const RIM = 146;
const RIM_BESIDE_OPEN_GROUP = 104;
const FAN_EDGE = 0.75;
const FULL_TURN = Math.PI * 2;

export function placeInFan({ option, part }: { option: number; part: number }, parts: number[]): number {
  return (option / parts.length) * FAN_SLICES + part - straightAhead(parts[option] ?? 0);
}

export function spotToward(push: Push, parts: number[], open: number | null): Spot {
  const toward = optionToward(push, parts.length);
  const kept = open !== null && isBesideFan(push, open, parts) ? open : null;
  const rim = kept === null || kept === toward ? RIM : RIM_BESIDE_OPEN_GROUP;
  if (Math.hypot(push.x, push.y) <= rim) {
    return { option: toward, part: null };
  }
  return inFan(push, kept ?? toward, parts);
}

function inFan(push: Push, option: number | null, parts: number[]): Spot {
  const count = option === null ? 0 : (parts[option] ?? 0);
  if (option === null || count === 0) {
    return { option, part: null };
  }
  return { option, part: Math.max(0, Math.min(count - 1, Math.round(partToward(push, option, parts)))) };
}

function isBesideFan(push: Push, option: number, parts: number[]): boolean {
  const count = parts[option] ?? 0;
  const part = partToward(push, option, parts);
  return count > 0 && part >= -FAN_EDGE && part <= count - 1 + FAN_EDGE;
}

function partToward({ x, y }: Push, option: number, parts: number[]): number {
  const slices = (Math.atan2(x, -y) / FULL_TURN) * FAN_SLICES - (option / parts.length) * FAN_SLICES;
  const nearestWay = slices - Math.round(slices / FAN_SLICES) * FAN_SLICES;
  return nearestWay + straightAhead(parts[option] ?? 0);
}

function straightAhead(count: number): number {
  return Math.floor((count - 1) / 2);
}
