import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { MathUtils, Plane, Vector3 } from "three";

import type { Bounds } from "../../lib/plan/geometry.ts";

const PACE = 6;
const NEARLY = 0.004;
const LONGEST_FRAME = 0.05;

export function Cutaway({ kept, start }: { kept: Bounds; start: Bounds }): ReactNode {
  const gl = useThree((state) => state.gl);
  const planes = useMemo(
    () => ({
      left: new Plane(new Vector3(1, 0, 0), -start.left),
      right: new Plane(new Vector3(-1, 0, 0), start.right),
      top: new Plane(new Vector3(0, 0, 1), -start.top),
      bottom: new Plane(new Vector3(0, 0, -1), start.bottom),
    }),
    [start],
  );
  const isWhole = kept === start;

  useLayoutEffect(
    () => () => {
      gl.clippingPlanes = [];
      invalidate();
    },
    [gl],
  );

  useFrame((_, delta) => {
    const share = 1 - Math.exp(-Math.min(delta, LONGEST_FRAME) * PACE);
    const goals = [
      [planes.left, -kept.left],
      [planes.right, kept.right],
      [planes.top, -kept.top],
      [planes.bottom, kept.bottom],
    ] as const;
    let farthest = 0;
    for (const [plane, goal] of goals) {
      farthest = Math.max(farthest, Math.abs(goal - plane.constant));
      plane.constant = MathUtils.lerp(plane.constant, goal, share);
    }
    const isThere = farthest < NEARLY;
    gl.clippingPlanes = isWhole && isThere ? [] : Object.values(planes);
    if (!isThere) {
      invalidate();
    }
  }, -1);

  return null;
}
