import { useEffect } from "react";

import { hasModifier, isInFormControl } from "./keys.ts";

const TO_ACT = new Set(["Enter", " "]);

export function usePointingMark(): void {
  useEffect(() => {
    const { documentElement: page } = document;
    const listeners = new AbortController();
    const beforeOthers = { signal: listeners.signal, capture: true };
    const mark = (isPointing: boolean): void => {
      page.toggleAttribute("data-pointing", isPointing);
    };
    const seeKey = (event: KeyboardEvent): void => {
      const isForFocus = event.key === "Tab" || (TO_ACT.has(event.key) && !isInFormControl(event));
      if (isForFocus && !hasModifier(event)) {
        mark(false);
      }
    };

    globalThis.addEventListener("pointerdown", () => mark(true), beforeOthers);
    globalThis.addEventListener("keydown", seeKey, beforeOthers);
    return () => {
      listeners.abort();
      mark(false);
    };
  }, []);
}
