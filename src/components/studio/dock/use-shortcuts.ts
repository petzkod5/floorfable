import { useEffect, useEffectEvent } from "react";

import { isForFocusedControl, isTyping } from "../../keys.ts";
import { isPressed } from "./shortcuts.ts";
import type { Command } from "./tool.ts";

export function useShortcuts(commands: Command[]): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (isTyping(event) || isForFocusedControl(event)) {
      return;
    }
    const command = commands.find((one) => isFor(one, event));
    if (command) {
      event.preventDefault();
      if (command.isOff !== true && (command.mayRepeat === true || !event.repeat)) {
        command.use();
      }
    }
  });

  useEffect(() => {
    const listeners = new AbortController();
    globalThis.addEventListener("keydown", (event) => press(event), { signal: listeners.signal });
    return () => listeners.abort();
  }, []);
}

function isFor({ shortcut, otherShortcut }: Command, event: KeyboardEvent): boolean {
  return [shortcut, otherShortcut].some((keys) => typeof keys === "string" && isPressed(keys, event));
}
