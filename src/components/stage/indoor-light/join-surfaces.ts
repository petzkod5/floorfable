import { itemAt } from "../../../lib/item-at.ts";
import { dot } from "./chart.ts";
import type { Surface, Triple } from "./chart.ts";
import { hasSameContent } from "./same-content.ts";
import { isInShaft, reachOf } from "./shafts.ts";
import type { Reach, Shaft } from "./shafts.ts";

type Placed = { surface: Surface; corners: Triple[]; canJoin: boolean };
type Panel = { index: number; surface: Surface; depth: number; across: Reach; up: Reach };

const UPRIGHT = 0.01;
const SAME_PLANE = 0.002;
const TOUCHING = 0.01;
const SHARED_EDGE = 0.04;

export function joinSurfaces(placed: Placed[], shafts: Shaft[]): number[] {
  const groups = placed.map((_, index) => index);
  const rootOf = (index: number): number => {
    const next = itemAt(groups, index);
    return next === index ? index : rootOf(next);
  };
  const panels = placed
    .flatMap((one, index) => panelOf(one, index))
    .toSorted((first, second) => first.depth - second.depth);
  for (const [at, panel] of panels.entries()) {
    for (let next = at + 1; next < panels.length; next++) {
      const other = itemAt(panels, next);
      if (other.depth - panel.depth > SAME_PLANE) {
        break;
      }
      if (isOneSurface(panel, other, shafts)) {
        const [first, second] = [rootOf(panel.index), rootOf(other.index)];
        groups[Math.max(first, second)] = Math.min(first, second);
      }
    }
  }
  return groups.map((_, index) => rootOf(index));
}

function panelOf({ surface, corners, canJoin }: Placed, index: number): Panel[] {
  const { facing } = surface;
  if (!canJoin || Math.abs(facing[1]) > UPRIGHT) {
    return [];
  }
  const across: Triple = [facing[2], 0, -facing[0]];
  const { to: depth } = reachOf(corners, facing);
  return [{ index, surface, depth, across: reachOf(corners, across), up: reachOf(corners, [0, 1, 0]) }];
}

function isOneSurface(panel: Panel, other: Panel, shafts: Shaft[]): boolean {
  const { facing, ...rest } = panel.surface;
  const { facing: otherFacing, ...otherRest } = other.surface;
  const [aside, upward] = [sharedBy(panel.across, other.across), sharedBy(panel.up, other.up)];
  const [wide, high] = [aside.to - aside.from, upward.to - upward.from];
  const isTouching = Math.min(wide, high) > -TOUCHING && Math.max(wide, high) > SHARED_EDGE;
  if (!isTouching || dot(facing, otherFacing) < 1 - UPRIGHT || !hasSameContent(rest, otherRest)) {
    return false;
  }
  const across: Triple = [facing[2], 0, -facing[0]];
  const contact = { facing, depth: panel.depth, across, aside, height: (upward.from + upward.to) / 2 };
  return shafts.some((shaft) => isInShaft(contact, shaft));
}

function sharedBy(one: Reach, other: Reach): Reach {
  return { from: Math.max(one.from, other.from), to: Math.min(one.to, other.to) };
}
