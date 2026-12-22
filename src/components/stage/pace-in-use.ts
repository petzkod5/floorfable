import { adjustPace, atFullPace } from "../../lib/pace.ts";
import type { MotionRef } from "./motion.ts";

let pace = atFullPace();

export function stepInUse(): number {
  return pace.step;
}

export function reportFrames(time: number, loads: number[]): void {
  pace = adjustPace(pace, time, loads);
}

export function isDrawnPlainly(motion: MotionRef): boolean {
  return motion.current.isMoving && pace.step > 0;
}
