import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { ReactNode } from "react";

const BEFORE_ALL_OTHERS = -2;
const AFTER_ALL_OTHERS = 3;
const PATIENCE = 5;

export function FrameGuard(): ReactNode {
  const unfinished = useRef(0);
  const [isStuck, setIsStuck] = useState(false);

  useFrame(() => {
    unfinished.current += 1;
    if (unfinished.current > PATIENCE) {
      setIsStuck(true);
    }
  }, BEFORE_ALL_OTHERS);
  useFrame(() => {
    unfinished.current = 0;
  }, AFTER_ALL_OTHERS);

  if (isStuck) {
    throw new Error("The 3D view stopped, because no frame could be finished any more.");
  }
  return null;
}
