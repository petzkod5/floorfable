import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";

import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";
import { ScrollSteps } from "./scroll-steps.ts";
import { useClicks } from "./use-clicks.ts";

type HandMouse = { onPutDown: () => void; onStep: (way: Way) => void; onRightClick: () => void };

const MENU_COMES_WITHIN = 500;

export function useHandMouse(view: RefObject<HTMLElement | null>, isActive: boolean, actions: HandMouse): void {
  const onStep = useEffectEvent(actions.onStep);
  useClicks(view, isActive, ({ button }) => {
    if (button === "right") {
      withoutMenu();
      actions.onRightClick();
    } else if (button === "main") {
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

    current.addEventListener("wheel", scroll, { signal, passive: false });
    current.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
    return () => listeners.abort();
  }, [view, isActive]);
}

function withoutMenu(): void {
  const signal = AbortSignal.timeout(MENU_COMES_WITHIN);
  globalThis.addEventListener("contextmenu", (event) => event.preventDefault(), { signal, capture: true, once: true });
}
