import type { Spot } from "../../lib/plan/geometry.ts";

export type SeenPose = Spot & { heading: number };
export type PoseStore = {
  get: () => SeenPose;
  set: (pose: SeenPose) => void;
  subscribe: (listener: () => void) => () => void;
};

const SMALLEST_CHANGE = 0.004;

export function createPoseStore(): PoseStore {
  let shown: SeenPose = { x: 0, z: 0, heading: 0 };
  const listeners = new Set<() => void>();
  return {
    get: () => shown,
    set: (pose) => {
      const change = Math.abs(pose.x - shown.x) + Math.abs(pose.z - shown.z) + Math.abs(pose.heading - shown.heading);
      if (change < SMALLEST_CHANGE) {
        return;
      }
      shown = pose;
      for (const listener of listeners) {
        listener();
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
