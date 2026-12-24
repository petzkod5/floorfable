import { useSyncExternalStore } from "react";

import type { PoseStore, SeenPose } from "../../stage/pose-store.ts";

type Simple = string | number | boolean | null;

export function usePose<Value extends Simple>(poses: PoseStore, read: (pose: SeenPose) => Value): Value | null {
  const readNow = (): Value | null => {
    const pose = poses.get();
    return pose && read(pose);
  };
  return useSyncExternalStore(poses.subscribe, readNow, () => null);
}
