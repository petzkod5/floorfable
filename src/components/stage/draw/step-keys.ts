import { useEffect, useEffectEvent } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import { ARROW_WAYS } from "./arrow-ways.ts";

type KeyActions = {
  step: (way: Spot, isLarge: boolean) => void;
  settle: () => void;
  remove: () => void;
  leave: () => void;
};

export const LEAST_SIDEWAYS = 0.35;
export const LARGE_STEP = 10;
const PAUSE = 600;

export function answerKey(event: ReactKeyboardEvent, { step, settle, remove, leave }: KeyActions): void {
  const way = ARROW_WAYS.get(event.key);
  const others = new Map([
    ["Enter", settle],
    ["Delete", remove],
    ["Backspace", remove],
    ["Escape", leave],
  ]);
  const act = way ? (): void => step(way, event.shiftKey) : others.get(event.key);
  if (act && !(event.ctrlKey || event.metaKey || event.altKey || (event.repeat && !way))) {
    event.preventDefault();
    event.stopPropagation();
    act();
  }
}

export function usePause(nudge: object | null, settle: () => void): void {
  const settleLater = useEffectEvent(settle);
  useEffect(() => {
    if (!nudge) {
      return;
    }
    const timer = setTimeout(() => settleLater(), PAUSE);
    return () => clearTimeout(timer);
  }, [nudge]);
}
