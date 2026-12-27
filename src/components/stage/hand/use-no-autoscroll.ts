import { useEffect } from "react";
import type { RefObject } from "react";

const MIDDLE_BUTTON = 1;

export function useNoAutoscroll(view: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const listeners = new AbortController();
    const holdStill = (event: MouseEvent): void => {
      if (event.button === MIDDLE_BUTTON) {
        event.preventDefault();
      }
    };
    view.current?.addEventListener("mousedown", holdStill, { signal: listeners.signal });
    return () => listeners.abort();
  }, [view]);
}
