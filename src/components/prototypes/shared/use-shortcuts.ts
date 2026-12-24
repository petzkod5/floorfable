import { useEffect, useEffectEvent } from "react";

export type Shortcuts = Record<string, () => void>;

export function useShortcuts(shortcuts: Shortcuts): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const { target, metaKey, ctrlKey, altKey, repeat } = event;
    const isTyping = target instanceof HTMLInputElement || target instanceof HTMLSelectElement;
    if (isTyping || metaKey || ctrlKey || altKey || repeat) {
      return;
    }
    shortcuts[event.key.toLowerCase()]?.();
  });

  useEffect(() => {
    const listeners = new AbortController();
    globalThis.addEventListener("keydown", (event) => press(event), { signal: listeners.signal });
    return () => listeners.abort();
  }, []);
}
