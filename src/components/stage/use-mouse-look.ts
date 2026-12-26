import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import type { RefObject } from "react";

import { freeMouse } from "../held-mouse.ts";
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

export function isHeldBy(canvas: HTMLCanvasElement): boolean {
  return document.pointerLockElement === canvas;
}

export async function holdMouse(canvas: HTMLCanvasElement, leaving: AbortSignal): Promise<void> {
  const answer = letGoIfLeft(canvas, leaving);
  try {
    await canvas.requestPointerLock();
  } catch (error) {
    answer.abort();
    console.info("The browser kept the mouse, so drag to look around.", error);
  }
}

function letGoIfLeft(canvas: HTMLCanvasElement, leaving: AbortSignal): AbortController {
  const answer = new AbortController();
  const hearAnswer = (): void => {
    answer.abort();
    if (leaving.aborted && isHeldBy(canvas)) {
      freeMouse();
    }
  };
  document.addEventListener("pointerlockchange", hearAnswer, { signal: answer.signal });
  document.addEventListener("pointerlockerror", hearAnswer, { signal: answer.signal });
  return answer;
}
