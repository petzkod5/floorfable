import { useEffect, useEffectEvent } from "react";

export function useEscape(onEscape: () => void): void {
  const leave = useEffectEvent(onEscape);

  useEffect(() => {
    const listeners = new AbortController();
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          leave();
        }
      },
      { signal: listeners.signal },
    );
    return () => listeners.abort();
  }, []);
}
