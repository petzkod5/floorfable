import { FLOOR_THICKNESS } from "../../../lib/house/level.ts";
import { stairOpening } from "../../../lib/house/stairs.ts";
import type { HouseStair } from "../../../lib/house/stairs.ts";
import { cornersOf } from "../../../lib/plan/box.ts";
import type { Box } from "../../../lib/plan/box.ts";
import { dot } from "./chart.ts";
import type { Triple } from "./chart.ts";

export type Reach = { from: number; to: number };
export type Shaft = Reach & { boxes: Triple[][] };
export type Contact = { facing: Triple; depth: number; across: Triple; aside: Reach; height: number };

const BESIDE = 0.1;
const JUST_PAST = 0.02;
const SHARED = 0.04;

export function shaftsOf(stairs: HouseStair[]): Shaft[] {
  return stairs
    .filter(({ isOpen }) => isOpen)
    .flatMap((stair) => {
      const ceiling = stair.top - FLOOR_THICKNESS - JUST_PAST;
      return [
        { boxes: stair.ramps.map(({ box }) => cornersOfBox(box)), from: stair.bottom, to: ceiling },
        { boxes: stairOpening(stair).map((box) => cornersOfBox(box)), from: ceiling, to: stair.top + JUST_PAST },
      ];
    });
}

function cornersOfBox(box: Box): Triple[] {
  return cornersOf(box).map(({ x, z }) => [x, 0, z]);
}

export function isInShaft({ facing, depth, across, aside, height }: Contact, { boxes, from, to }: Shaft): boolean {
  const beside = boxes.filter((corners) => {
    const ahead = reachOf(corners, facing);
    return depth > ahead.from - BESIDE && depth < ahead.to + BESIDE;
  });
  if (beside.length === 0 || height < from || height > to) {
    return false;
  }
  const open = reachOf(beside.flat(), across);
  const shared = Math.min(aside.to, open.to) - Math.max(aside.from, open.from);
  const isSideways = aside.to - aside.from < SHARED;
  return isSideways ? aside.from > open.from + SHARED && aside.to < open.to - SHARED : shared > SHARED;
}

export function reachOf(corners: Triple[], axis: Triple): Reach {
  const places = corners.map((corner) => dot(corner, axis));
  return { from: Math.min(...places), to: Math.max(...places) };
}
