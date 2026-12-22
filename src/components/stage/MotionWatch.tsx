import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Matrix4 } from "three";

import { RISE_SECONDS } from "../../lib/plan/rise.ts";
import type { MotionRef } from "./motion.ts";
import type { RiseRef } from "./rise.ts";

const AFTER_CAMERA = -0.5;
const REST_MILLISECONDS = 200;

export function MotionWatch({ motion, rise }: { motion: MotionRef; rise: RiseRef }): ReactNode {
  const lastPlace = useRef(new Matrix4());
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isRestDue = useRef(false);

  useEffect(() => () => clearTimeout(rest.current), []);

  useFrame(({ camera }) => {
    camera.updateMatrixWorld();
    const isRising = rise.current.seconds < RISE_SECONDS;
    if (!isRising && lastPlace.current.equals(camera.matrixWorld)) {
      motion.current.isMoving &&= !isRestDue.current;
      return;
    }
    lastPlace.current.copy(camera.matrixWorld);
    motion.current.isMoving = true;
    isRestDue.current = false;
    clearTimeout(rest.current);
    rest.current = setTimeout(() => {
      isRestDue.current = true;
      invalidate();
    }, REST_MILLISECONDS);
  }, AFTER_CAMERA);

  return null;
}
