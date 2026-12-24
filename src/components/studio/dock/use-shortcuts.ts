import { useEffect, useEffectEvent } from "react";

import { hasModifier, isTyping } from "../../keys.ts";
import type { Command } from "./tool.ts";

export function useShortcuts(commands: Command[]): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || hasModifier(event) || isTyping(event)) {
      return;
    }
    commands.find(({ shortcut }) => shortcut !== null && isPressed(shortcut, event))?.use();
  });

  useEffect(() => {
    const listeners = new AbortController();
    globalThis.addEventListener("keydown", (event) => press(event), { signal: listeners.signal });
    return () => listeners.abort();
  }, []);
}

function isPressed(shortcut: string, { key, code }: KeyboardEvent): boolean {
  return key.toUpperCase() === shortcut || code === `Digit${shortcut}`;
}
