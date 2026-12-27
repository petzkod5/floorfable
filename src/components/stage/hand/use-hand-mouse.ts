import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";

import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";
import { isMouseHeld } from "../../held-mouse.ts";
import { ScrollSteps } from "./scroll-steps.ts";

type HandMouse = { onPutDown: () => void; onStep: (way: Way) => void; onOpen: () => void };
type Press = { x: number; y: number; wasHeld: boolean };

const LONGEST_CLICK = 5;
const RIGHT_BUTTON = 2;
const MENU_COMES_WITHIN = 500;

export function useHandMouse(view: RefObject<HTMLElement | null>, isActive: boolean, actions: HandMouse): void {
  const onStep = useEffectEvent(actions.onStep);
  const release = useEffectEvent((event: PointerEvent, press: Press) => {
    if (asksForWindow(event)) {
      if (press.wasHeld || isClick(event, press)) {
        withoutMenu();
        actions.onOpen();
      }
    } else if (event.button === 0 && press.wasHeld && isMouseHeld()) {
      actions.onPutDown();
    }
  });

  useEffect(() => {
    const { current } = view;
    if (!isActive || !current) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;
    const scrolled = new ScrollSteps();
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
    const scroll = (event: WheelEvent): void => {
      if (event.ctrlKey) {
        return;
      }
      event.preventDefault();
      const { way, count } = scrolled.take(event);
      for (let step = 0; step < count; step++) {
        onStep(way);
      }
    };

    current.addEventListener("pointerdown", pressDown, { signal });
    current.addEventListener("pointerup", letGo, { signal });
    current.addEventListener("wheel", scroll, { signal, passive: false });
    current.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
    return () => listeners.abort();
  }, [view, isActive]);
}

function asksForWindow({ button, ctrlKey }: PointerEvent): boolean {
  return button === RIGHT_BUTTON || (button === 0 && ctrlKey);
}

function isClick({ clientX, clientY }: PointerEvent, { x, y }: Press): boolean {
  return Math.hypot(clientX - x, clientY - y) <= LONGEST_CLICK;
}

function withoutMenu(): void {
  const signal = AbortSignal.timeout(MENU_COMES_WITHIN);
  globalThis.addEventListener("contextmenu", (event) => event.preventDefault(), { signal, capture: true, once: true });
}
