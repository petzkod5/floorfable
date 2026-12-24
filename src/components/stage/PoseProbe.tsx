import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { Euler } from "three";

import type { PoseStore } from "./pose-store.ts";

export function PoseProbe({ poses }: { poses: PoseStore }): ReactNode {
  const turn = useMemo(() => new Euler(), []);
  useFrame(({ camera }) => {
    const { y: heading } = turn.setFromQuaternion(camera.quaternion, "YXZ");
    poses.set({ x: camera.position.x, z: camera.position.z, heading });
  });
  return null;
}
