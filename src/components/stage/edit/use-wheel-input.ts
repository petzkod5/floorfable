import { useEffect, useEffectEvent } from "react";

import { WHEEL_RADIUS } from "../../../lib/action-wheel.ts";
import type { Push } from "../../../lib/action-wheel.ts";
import { WHEEL_KEY } from "./use-edit-keys.ts";

type WheelInput = {
  onPush: (by: Push) => void;
  onPoint: (at: Push) => boolean;
  onLetGo: () => void;
  onChoose: () => void;
  onCancel: () => void;
};

const ARROWS = new Map<string, Push>([
  ["ArrowUp", { x: 0, y: -WHEEL_RADIUS }],
  ["ArrowDown", { x: 0, y: WHEEL_RADIUS }],
  ["ArrowLeft", { x: -WHEEL_RADIUS, y: 0 }],
  ["ArrowRight", { x: WHEEL_RADIUS, y: 0 }],
]);

export function useWheelInput({ onChoose, onPush, onPoint, onLetGo, onCancel }: WheelInput): void {
  useWheelMouse({ onPush, onPoint, onChoose });
  useWheelKeys({ onPush, onLetGo, onChoose, onCancel });
}

function useWheelMouse({ onPush, onPoint, onChoose }: Pick<WheelInput, "onPush" | "onPoint" | "onChoose">): void {
  const push = useEffectEvent(onPush);
  const point = useEffectEvent(onPoint);
  const choose = useEffectEvent(onChoose);

  useEffect(() => {
    const listeners = new AbortController();
    const beforeOthers = { signal: listeners.signal, capture: true };
    let isPressed = false;

    const steer = (event: PointerEvent): void => {
      event.stopPropagation();
      if (!point({ x: event.clientX, y: event.clientY })) {
        push({ x: event.movementX, y: event.movementY });
      }
    };
    const press = (event: PointerEvent): void => {
      event.stopPropagation();
      point({ x: event.clientX, y: event.clientY });
      isPressed = true;
    };
    const release = (event: Event): void => {
      event.stopPropagation();
      if (isPressed) {
        choose();
      }
    };

    globalThis.addEventListener("pointermove", steer, beforeOthers);
    globalThis.addEventListener("pointerdown", press, beforeOthers);
    globalThis.addEventListener("pointerup", release, beforeOthers);
    return () => listeners.abort();
  }, []);
}

function useWheelKeys({ onPush, onLetGo, onChoose, onCancel }: Omit<WheelInput, "onPoint">): void {
  const push = useEffectEvent(onPush);
  const letGo = useEffectEvent(onLetGo);
  const choose = useEffectEvent(onChoose);
  const cancel = useEffectEvent(onCancel);

  useEffect(() => {
    const listeners = new AbortController();
    const beforeOthers = { signal: listeners.signal, capture: true };

    const release = ({ code }: KeyboardEvent): void => {
      if (code === WHEEL_KEY) {
        letGo();
      }
    };
    const press = (event: KeyboardEvent): void => {
      const by = ARROWS.get(event.key);
      if (by) {
        event.stopPropagation();
        event.preventDefault();
        push(by);
      } else if (event.key === "Enter") {
        event.stopPropagation();
        event.preventDefault();
        if (!event.repeat) {
          choose();
        }
      } else if (event.key === "Escape") {
        event.stopPropagation();
        cancel();
      }
    };

    globalThis.addEventListener("keyup", release, beforeOthers);
    globalThis.addEventListener("keydown", press, beforeOthers);
    globalThis.addEventListener("blur", () => cancel(), beforeOthers);
    return () => listeners.abort();
  }, []);
}
