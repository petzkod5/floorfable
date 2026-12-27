import { useEffect, useEffectEvent } from "react";

import { hasModifier, isTyping } from "../../keys.ts";

const DELETES = new Set(["Delete", "Backspace"]);

export function useDeleteKey(isActive: boolean, onDelete: () => void): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (DELETES.has(event.key) && !event.repeat && !hasModifier(event) && !isTyping(event)) {
      onDelete();
    }
  });

  useEffect(() => {
    if (!isActive) {
      return;
    }
    const listeners = new AbortController();
    globalThis.addEventListener("keydown", (event) => press(event), { signal: listeners.signal });
    return () => listeners.abort();
  }, [isActive]);
}
