import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import type { Vector2 } from "three";

import { findFocus } from "../find-focus.ts";
import type { MotionRef } from "../motion.ts";
import { asPerspective } from "../perspective.ts";
import { prefersStillness } from "../prefers-stillness.ts";

export type FocusRef = RefObject<{ distance: number } | null>;

const BEFORE_FRAMES_ARE_TIMED = -0.4;
const PULL_SECONDS = 0.08;
const FIRST_FRAME = 1 / 60;
const LONGEST_FRAME = 0.1;
const CLOSE_ENOUGH = 0.005;

type FocusPullerProps = { focus: FocusRef; motion: MotionRef; isPainting: boolean };

export function FocusPuller({ focus, motion, isPainting }: FocusPullerProps): ReactNode {
  const isPulling = useRef(false);

  useEffect(() => {
    invalidate();
    return () => {
      focus.current = null;
      invalidate();
    };
  }, [focus]);

  useFrame(({ scene, camera, pointer }, delta) => {
    const aim: Vector2 | undefined = isPainting ? pointer : undefined;
    const wanted = 1 / findFocus(scene, asPerspective(camera), aim);
    const before = focus.current ? 1 / focus.current.distance : wanted;
    const isThere = Math.abs(wanted - before) < CLOSE_ENOUGH || prefersStillness();
    const seconds = isPulling.current ? Math.min(delta, LONGEST_FRAME) : FIRST_FRAME;
    const now = isThere ? wanted : wanted + (before - wanted) * Math.exp(-seconds / PULL_SECONDS);
    focus.current = { distance: 1 / now };
    isPulling.current = !isThere;
    if (!isThere) {
      motion.current.isMoving = true;
      invalidate();
    }
  }, BEFORE_FRAMES_ARE_TIMED);

  return null;
}
