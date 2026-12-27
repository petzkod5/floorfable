import { invalidate } from "@react-three/fiber";
import { useEffect, useEffectEvent } from "react";

import { freeMouse, isMouseHeld } from "../held-mouse.ts";
import { hasModifier, isInFormControl } from "../keys.ts";
import { rememberDeed } from "../used-hints.ts";
import type { EntryRef } from "./entry.ts";
import type { HeldActions, WalkAction } from "./walk-actions.ts";

const KEY_ACTIONS = new Map<string, WalkAction>([
  ["KeyW", "forward"],
  ["ArrowUp", "forward"],
  ["KeyS", "back"],
  ["ArrowDown", "back"],
  ["KeyA", "left"],
  ["KeyD", "right"],
  ["ArrowLeft", "turn-left"],
  ["ArrowRight", "turn-right"],
  ["ShiftLeft", "run"],
  ["ShiftRight", "run"],
]);

const TO_WALK = new Set<WalkAction>(["forward", "back", "left", "right"]);

export function useWalkKeys(held: HeldActions, entry: EntryRef, onLeave: () => void): void {
  const leave = useEffectEvent(onLeave);

  useEffect(() => {
    const actions = held.current;
    const listeners = new AbortController();
    const { signal } = listeners;

    const press = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        if (!event.repeat) {
          freeMouseOr(leave);
        }
        return;
      }
      const action = KEY_ACTIONS.get(event.code);
      if (!action || event.defaultPrevented || isInFormControl(event) || hasModifier(event)) {
        return;
      }
      if (action !== "run") {
        event.preventDefault();
        entry.current.skip = true;
      }
      if (TO_WALK.has(action)) {
        rememberDeed("walk");
      }
      actions.add(action);
      invalidate();
    };
    const release = (event: KeyboardEvent): void => {
      const action = KEY_ACTIONS.get(event.code);
      if (action) {
        actions.delete(action);
        invalidate();
      }
    };

    globalThis.addEventListener("keydown", press, { signal });
    globalThis.addEventListener("keyup", release, { signal });
    globalThis.addEventListener("blur", () => actions.clear(), { signal });
    return () => {
      actions.clear();
      listeners.abort();
    };
  }, [held, entry]);
}

function freeMouseOr(leave: () => void): void {
  if (isMouseHeld()) {
    freeMouse();
  } else {
    leave();
  }
}
