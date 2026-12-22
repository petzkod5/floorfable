import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import type { RefObject } from "react";

import { clamp } from "../../lib/plan/geometry.ts";

export type Look = { heading: number; pitch: number };

const RADIANS_PER_PIXEL = 0.004;
const STEEPEST_PITCH = 1.2;

export function useDragToLook(canvas: HTMLCanvasElement, look: RefObject<Look>): void {
  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;

    const grab = ({ pointerId }: PointerEvent): void => canvas.setPointerCapture(pointerId);
    const drag = ({ pointerId, movementX, movementY }: PointerEvent): void => {
      if (!canvas.hasPointerCapture(pointerId)) {
        return;
      }
      look.current.heading += movementX * RADIANS_PER_PIXEL;
      look.current.pitch = clamp(look.current.pitch + movementY * RADIANS_PER_PIXEL, -STEEPEST_PITCH, STEEPEST_PITCH);
      invalidate();
    };

    canvas.addEventListener("pointerdown", grab, { signal });
    canvas.addEventListener("pointermove", drag, { signal });
    canvas.style.touchAction = "none";
    return () => listeners.abort();
  }, [canvas, look]);
}
