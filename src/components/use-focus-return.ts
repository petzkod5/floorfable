import { useEffect, useLayoutEffect, useRef } from "react";

import { findFocused } from "./use-borrowed-focus.ts";

export function useFocusReturn(isAway: boolean, heir: string): void {
  const before = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (isAway) {
      return;
    }
    return () => {
      before.current = findFocused();
    };
  }, [isAway]);

  useEffect(() => {
    if (!isAway) {
      return;
    }
    return () => {
      const { current } = before;
      if (current) {
        const next = current.checkVisibility() ? current : document.querySelector<HTMLElement>(heir);
        next?.focus({ preventScroll: true });
      }
    };
  }, [isAway, heir]);
}
