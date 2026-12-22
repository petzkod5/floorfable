import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import type { RefObject } from "react";

import { turnLook } from "./look.ts";
import type { Look } from "./look.ts";

const RADIANS_PER_PIXEL = 0.0022;
const LONGEST_CLICK = 5;

export function useMouseLook(canvas: HTMLCanvasElement, look: RefObject<Look>): void {
  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    let dragged = 0;

    const startClick = (): void => {
      dragged = 0;
    };
    const move = ({ movementX, movementY }: PointerEvent): void => {
      dragged += Math.hypot(movementX, movementY);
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
        document.exitPointerLock();
      }
    };
  }, [canvas, look]);
}

export function isHeldBy(canvas: HTMLCanvasElement): boolean {
  return document.pointerLockElement === canvas;
}

async function holdMouse(canvas: HTMLCanvasElement, leaving: AbortSignal): Promise<void> {
  try {
    await canvas.requestPointerLock();
    if (leaving.aborted && isHeldBy(canvas)) {
      document.exitPointerLock();
    }
  } catch (error) {
    console.info("The browser kept the mouse, so drag to look around.", error);
  }
}
