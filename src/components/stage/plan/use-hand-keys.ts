import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";

import { hasModifier, isTyping } from "../../keys.ts";
import type { Hold } from "./take-hold.ts";

type HandKeys = {
  hold: RefObject<Hold | null>;
  turn: (by: number) => void;
  remove: () => void;
  escape: () => void;
};

export const EIGHTH_TURN = Math.PI / 4;

export function useHandKeys(isActive: boolean, { hold, turn, remove, escape }: HandKeys): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const actions = new Map([
      [",", () => turn(EIGHTH_TURN)],
      [".", () => turn(-EIGHTH_TURN)],
      ["Delete", remove],
      ["Backspace", remove],
      ["Escape", escape],
    ]);
    if (!isTyping(event) && !hasModifier(event) && !event.repeat) {
      actions.get(event.key)?.();
    }
  });
  const snap = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Alt" && hold.current?.grip === "body") {
      event.preventDefault();
      hold.current.show({}, event.type === "keydown");
    }
  });

  useEffect(() => {
    if (!isActive) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;
    globalThis.addEventListener("keydown", (event) => press(event), { signal });
    globalThis.addEventListener("keydown", (event) => snap(event), { signal });
    globalThis.addEventListener("keyup", (event) => snap(event), { signal });
    return () => listeners.abort();
  }, [isActive]);
}
