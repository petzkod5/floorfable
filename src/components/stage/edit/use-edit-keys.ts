import { useEffect, useEffectEvent } from "react";

import { hasModifier, isTyping } from "../../keys.ts";
import type { Editing } from "./editing.ts";

export const WHEEL_KEY = "KeyE";

export function useEditKeys({ editor, choice, aimedAt, onChoice }: Editing, walking: boolean): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && !walking && editor.paint) {
      editor.onPutAway();
    } else if (isUndo(event) && editor.canUndo) {
      event.preventDefault();
      editor.onUndo();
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

function isUndo(event: KeyboardEvent): boolean {
  const { key, metaKey, ctrlKey, shiftKey } = event;
  return key.toLowerCase() === "z" && (metaKey || ctrlKey) && !shiftKey && !isTyping(event);
}

function isWheelKey(event: KeyboardEvent): boolean {
  return event.code === WHEEL_KEY && !event.repeat && !hasModifier(event) && !isTyping(event);
}
