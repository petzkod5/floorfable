import { invalidate, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { RefObject } from "react";
import type { Color } from "three";

const PACE = 7;
const NEARLY = 0.002;
const LONGEST_FRAME = 0.05;

export function useEasingColor(goal: Color): RefObject<Color> {
  const shown = useRef(goal);
  useFrame((_, delta) => {
    const now = shown.current;
    if (now === goal) {
      return;
    }
    const isThere = Math.abs(now.r - goal.r) + Math.abs(now.g - goal.g) + Math.abs(now.b - goal.b) < NEARLY;
    shown.current = isThere ? goal : now.clone().lerp(goal, 1 - Math.exp(-Math.min(delta, LONGEST_FRAME) * PACE));
    invalidate();
  }, -1);
  return shown;
}
