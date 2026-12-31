import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";

import { isMouseHeld } from "../../held-mouse.ts";

export type Click = { button: "main" | "middle" | "right"; hasShift: boolean };
type Press = { x: number; y: number; wasHeld: boolean };

const LONGEST_CLICK = 5;
const MIDDLE_BUTTON = 1;
const RIGHT_BUTTON = 2;

export function useClicks(
  view: RefObject<HTMLElement | null>,
  isActive: boolean,
  onClick: (click: Click) => void,
): void {
  const release = useEffectEvent((event: PointerEvent, press: Press) => {
    const button = buttonOf(event);
    const isMeant = button === "main" ? press.wasHeld && isMouseHeld() : press.wasHeld || isClick(event, press);
    if (button && isMeant) {
      onClick({ button, hasShift: event.shiftKey });
    }
  });

  useEffect(() => {
    const { current } = view;
    if (!isActive || !current) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;
    let press: Press | null = null;

    const pressDown = (event: PointerEvent): void => {
      press = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY, wasHeld: isMouseHeld() } : null;
    };
    const letGo = (event: PointerEvent): void => {
      if (press) {
        release(event, press);
      }
      press = null;
    };

    current.addEventListener("pointerdown", pressDown, { signal });
    current.addEventListener("pointerup", letGo, { signal });
    return () => listeners.abort();
  }, [view, isActive]);
}

function buttonOf({ button, ctrlKey }: PointerEvent): Click["button"] | null {
  if (button === RIGHT_BUTTON || (button === 0 && ctrlKey)) {
    return "right";
  }
  if (button === MIDDLE_BUTTON) {
    return "middle";
  }
  return button === 0 ? "main" : null;
}

function isClick({ clientX, clientY }: PointerEvent, { x, y }: Press): boolean {
  return Math.hypot(clientX - x, clientY - y) <= LONGEST_CLICK;
}
