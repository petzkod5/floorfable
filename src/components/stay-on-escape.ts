import type { RefCallback } from "react";

export function stayOnEscape(stay: () => void): RefCallback<HTMLElement> {
  return (question) => {
    const listeners = new AbortController();
    question?.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          stay();
        }
      },
      { signal: listeners.signal },
    );
    return () => listeners.abort();
  };
}
