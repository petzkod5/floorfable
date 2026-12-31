import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import type { RefObject } from "react";

import { freeMouse, holdMouse, isHeldBy } from "../held-mouse.ts";
import { rememberDeed } from "../used-hints.ts";
import { turnLook } from "./look.ts";
import type { Look } from "./look.ts";

const RADIANS_PER_PIXEL = 0.0022;
const LONGEST_CLICK = 5;
const FAR_ENOUGH_TO_LOOK = 80;

export function useMouseLook(canvas: HTMLCanvasElement, look: RefObject<Look>, mayHoldMouse: boolean): void {
  useEffect(() => {
    if (!mayHoldMouse) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;
    let dragged = 0;

    const startClick = (): void => {
      dragged = 0;
    };
    const move = ({ movementX, movementY, pointerId }: PointerEvent): void => {
      dragged += Math.hypot(movementX, movementY);
      if (dragged > FAR_ENOUGH_TO_LOOK && (isHeldBy(canvas) || canvas.hasPointerCapture(pointerId))) {
        rememberDeed("look");
      }
      if (isHeldBy(canvas)) {
        turnLook(look, -movementX * RADIANS_PER_PIXEL, -movementY * RADIANS_PER_PIXEL);
        invalidate();
      }
    };
    const endClick = ({ pointerType, button }: PointerEvent): void => {
      if (pointerType === "mouse" && button === 0 && dragged < LONGEST_CLICK && !isHeldBy(canvas)) {
        void holdMouse(canvas, signal);
      }
    };

    canvas.addEventListener("pointerdown", startClick, { signal });
    canvas.addEventListener("pointermove", move, { signal });
    canvas.addEventListener("pointerup", endClick, { signal });
    return () => {
      listeners.abort();
      if (isHeldBy(canvas)) {
        freeMouse();
      }
    };
  }, [canvas, look, mayHoldMouse]);
}
