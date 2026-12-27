import { useEffect, useEffectEvent } from "react";

import type { Way } from "../../../lib/plan/furniture/turn-by-room.ts";
import { hasModifier, isTyping } from "../../keys.ts";
import { useSingleKeys } from "../../single-keys.ts";
import { keyOf } from "../plan/use-hand-keys.ts";

type TurnKeys = { onPutDown: () => void; onStep: (way: Way) => void; onSpin: (way: Way | null) => void };

const STEPS = new Map<string, Way>([
  [",", "left"],
  [".", "right"],
]);
const SPINS = new Map<string, Way>([
  ["KeyQ", "left"],
  ["KeyR", "right"],
]);
const PRESSED_WITH_ENTER = "button, a, input, select, textarea, summary";

export function useTurnKeys(isActive: boolean, actions: TurnKeys): void {
  const hasSingleKeys = useSingleKeys();
  const onSpin = useEffectEvent(actions.onSpin);
  const press = useEffectEvent((event: KeyboardEvent): string | null => {
    if (isTyping(event) || hasModifier(event) || event.repeat) {
      return null;
    }
    const step = STEPS.get(keyOf(event));
    const way = hasSingleKeys ? SPINS.get(event.code) : undefined;
    if (step) {
      actions.onStep(step);
    } else if (event.key === "Enter" && !isOnControl(event)) {
      event.preventDefault();
      actions.onPutDown();
    } else if (way) {
      actions.onSpin(way);
      return event.code;
    }
    return null;
  });

  useEffect(() => {
    if (!isActive) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;
    let spinning: string | null = null;
    const stop = (): void => {
      spinning = null;
      onSpin(null);
    };

    globalThis.addEventListener(
      "keydown",
      (event) => {
        spinning = press(event) ?? spinning;
      },
      { signal },
    );
    globalThis.addEventListener(
      "keyup",
      ({ code }) => {
        if (code === spinning) {
          stop();
        }
      },
      { signal },
    );
    globalThis.addEventListener("blur", stop, { signal });
    return () => {
      listeners.abort();
      stop();
    };
  }, [isActive]);
}

function isOnControl({ target }: KeyboardEvent): boolean {
  return target instanceof Element && target.closest(PRESSED_WITH_ENTER) !== null;
}
