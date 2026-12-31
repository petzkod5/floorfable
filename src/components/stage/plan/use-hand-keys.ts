import { useEffect, useEffectEvent } from "react";

import { hasModifier, isTyping } from "../../keys.ts";

type HandKeys = {
  holdAlt: (isAltHeld: boolean) => boolean;
  turn: (by: number) => void;
  remove: () => void;
  escape: () => void;
};

export const EIGHTH_TURN = Math.PI / 4;
const WITH_SHIFT = new Map([
  ["Comma", ","],
  ["Period", "."],
]);

export function useHandKeys(isActive: boolean, { holdAlt, turn, remove, escape }: HandKeys): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const actions = new Map([
      [",", () => turn(EIGHTH_TURN)],
      [".", () => turn(-EIGHTH_TURN)],
      ["Delete", remove],
      ["Backspace", remove],
      ["Escape", escape],
    ]);
    if (!isTyping(event) && !hasModifier(event) && !event.repeat) {
      actions.get(keyOf(event))?.();
    }
  });
  const pressAlt = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Alt" && holdAlt(event.type === "keydown")) {
      event.preventDefault();
    }
  });

  useEffect(() => {
    if (!isActive) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;
    globalThis.addEventListener("keydown", (event) => press(event), { signal });
    globalThis.addEventListener("keydown", (event) => pressAlt(event), { signal });
    globalThis.addEventListener("keyup", (event) => pressAlt(event), { signal });
    return () => listeners.abort();
  }, [isActive]);
}

export function keyOf({ key, code, shiftKey }: KeyboardEvent): string {
  return (shiftKey ? WITH_SHIFT.get(code) : null) ?? key;
}
