import { useEffect, useEffectEvent } from "react";

import { hasModifier, isTyping } from "../../keys.ts";
import type { Editing } from "./editing.ts";

export const WHEEL_KEY = "KeyE";

export function useEditKeys({ editor, choice, aimedAt, onChoice }: Editing, walking: boolean): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && !walking && editor.paint) {
      editor.onPutAway();
    } else if (isWheelKey(event) && walking && choice?.step !== "wheel") {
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
