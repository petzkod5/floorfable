import type { House } from "../../lib/house/house.ts";
import { roomAt } from "../../lib/house/room-at.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Point } from "../../lib/plan/path.ts";

export type Pose = Point & { heading: number; floor: number };
export type SeenPose = Pose & { room: number | null };
export type PoseStore = {
  get: () => SeenPose | null;
  moveTo: (house: House, pose: Pose) => void;
  clear: () => void;
  subscribe: (listener: () => void) => () => void;
};

export function createPoseStore(): PoseStore {
  let now: SeenPose | null = null;
  let seenIn: House | null = null;
  const listeners = new Set<() => void>();

  function change(next: SeenPose | null): void {
    now = next;
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    get: () => now,
    moveTo: (house, pose) => {
      const isSameHouse = seenIn === house;
      if (now && isSameHouse && isSamePose(now, pose)) {
        return;
      }
      seenIn = house;
      const before = isSameHouse && now?.floor === pose.floor ? now.room : null;
      change({ ...pose, room: roomAt(itemAt(house.levels, pose.floor), pose, before) });
    },
    clear: () => {
      if (now) {
        change(null);
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function isSamePose(first: Pose, second: Pose): boolean {
  return isSamePoint(first, second) && first.heading === second.heading && first.floor === second.floor;
}

function isSamePoint(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y && first.z === second.z;
}
