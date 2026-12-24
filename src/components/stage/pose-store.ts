import type { House } from "../../lib/house/house.ts";
import { roomAt } from "../../lib/house/room-at.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Spot } from "../../lib/plan/geometry.ts";

export type Pose = Spot & { heading: number; floor: number };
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

function isSamePose(first: Pose, second: Pose): boolean {
  return (
    first.x === second.x && first.z === second.z && first.heading === second.heading && first.floor === second.floor
  );
}
