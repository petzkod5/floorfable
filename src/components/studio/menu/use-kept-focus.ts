import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { findFocused } from "../../use-borrowed-focus.ts";

export function useKeptFocus(box: RefObject<HTMLElement | null>): void {
  const lastFocused = useRef<EventTarget | null>(null);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    box.current?.addEventListener(
      "focusin",
      ({ target }) => {
        lastFocused.current = target;
      },
      { signal },
    );
    return () => listeners.abort();
  }, [box]);

  useEffect(() => {
    const { current: last } = lastFocused;
    const wasTakenOut = last instanceof HTMLElement && !last.isConnected;
    if (wasTakenOut && findFocused() === null) {
      box.current?.focus({ preventScroll: true });
    }
    if (wasTakenOut) {
      lastFocused.current = null;
    }
  });
}
