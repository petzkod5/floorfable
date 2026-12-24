import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { PerspectiveCamera } from "three";

import { easeShift, shiftFor } from "./framing.ts";
import type { Inset } from "./framing.ts";

const LONGEST_FRAME = 0.05;
const BEFORE_CONTROLS = -2;

export function useViewShift(camera: PerspectiveCamera, inset: Inset): void {
  const { width, height } = useThree(({ size }) => size);
  const goal = useMemo(() => shiftFor(inset), [inset]);
  const shift = useRef(goal);

  useLayoutEffect(() => {
    if (shift.current !== goal) {
      invalidate();
    }
  }, [goal]);
  useLayoutEffect(() => () => camera.clearViewOffset(), [camera]);

  useFrame((_, delta) => {
    const next = easeShift(shift.current, goal, Math.min(delta, LONGEST_FRAME));
    if (next !== shift.current) {
      invalidate();
    }
    shift.current = next;
    camera.setViewOffset(width, height, next.x, next.y, width, height);
  }, BEFORE_CONTROLS);
}
