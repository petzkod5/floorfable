import { useEffect, useEffectEvent } from "react";

import { hasModifier, isTyping } from "../../keys.ts";
import { useSingleKeys } from "../../single-keys.ts";
import type { Editing } from "./editing.ts";

export const WHEEL_KEY = "KeyE";

export function useEditKeys({ editor, choice, aimedAt, onChoice }: Editing, walking: boolean, hasWheel: boolean): void {
  const hasSingleKeys = useSingleKeys();
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && !walking && editor.isOn) {
      editor.onPutAway();
    } else if (hasSingleKeys && isWheelKey(event) && hasWheel && choice?.step !== "wheel") {
      onChoice({ step: "wheel", target: aimedAt.current });
    }
  });

  useEffect(() => {
    const listeners = new AbortController();
    globalThis.addEventListener("keydown", (event) => press(event), { signal: listeners.signal });
    return () => listeners.abort();
  }, []);
}

function isWheelKey(event: KeyboardEvent): boolean {
  return event.code === WHEEL_KEY && !event.repeat && !hasModifier(event) && !isTyping(event);
}
