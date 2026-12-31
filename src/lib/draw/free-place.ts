import { itemAt } from "../item-at.ts";
import { boundsOf } from "../plan/geometry.ts";
import type { Bounds, Spot } from "../plan/geometry.ts";
import { sharedArea } from "./outlines.ts";

const MOST_SHARED = 0.01;

export function shiftBy(corners: Spot[], { x, z }: Spot): Spot[] {
  return corners.map((corner) => ({ x: corner.x + x, z: corner.z + z }));
}

export function findFreeShift(corners: Spot[], beside: Spot[][], taken: Spot[][]): Spot {
  return itemAt(findFreeShifts(corners, beside, taken), 0);
}

export function findFreeShifts(corners: Spot[], beside: Spot[][], taken: Spot[][]): Spot[] {
  const own = boundsOf(corners);
  const everything = boundsOf([...taken.flat(), ...corners]);
  const shifts = [...beside.map((outline) => boundsOf(outline)), everything].flatMap((other) =>
    shiftsBeside(own, other),
  );
  const isFree = (by: Spot): boolean => {
    const there = shiftBy(corners, by);
    return taken.every((outline) => sharedArea(there, outline) < MOST_SHARED);
  };
  return [...shifts.filter((by) => isFree(by)), { x: everything.right - own.left, z: 0 }];
}

function shiftsBeside(own: Bounds, other: Bounds): Spot[] {
  const [across, down] = [other.left - own.left, other.top - own.top];
  return [
    { x: other.right - own.left, z: down },
    { x: other.left - own.right, z: down },
    { x: across, z: other.bottom - own.top },
    { x: across, z: other.top - own.bottom },
  ];
}
