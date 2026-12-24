import { useEffect, useEffectEvent, useRef, useState } from "react";

import { optionToward, pushFurther } from "../../../lib/action-wheel.ts";
import type { Push } from "../../../lib/action-wheel.ts";
import { WHEEL_KEY } from "./use-edit-keys.ts";

const CENTER: Push = { x: 0, y: 0 };

export function useWheelPush(count: number, onLetGo: (option: number | null) => void): Push {
  const [shown, setShown] = useState(CENTER);
  const push = useRef(CENTER);
  const letGo = useEffectEvent(onLetGo);

  useEffect(() => {
    const listeners = new AbortController();
    const beforeOthers = { signal: listeners.signal, capture: true };
    const hold = (event: Event): void => event.stopPropagation();

    const steer = (event: PointerEvent): void => {
      hold(event);
      push.current = pushFurther(push.current, { x: event.movementX, y: event.movementY });
      setShown(push.current);
    };
    const release = ({ code }: KeyboardEvent): void => {
      if (code === WHEEL_KEY) {
        letGo(optionToward(push.current, count));
      }
    };
    const cancelOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        hold(event);
        letGo(null);
      }
    };

    globalThis.addEventListener("pointermove", steer, beforeOthers);
    globalThis.addEventListener("pointerdown", hold, beforeOthers);
    globalThis.addEventListener("pointerup", hold, beforeOthers);
    globalThis.addEventListener("keyup", release, beforeOthers);
    globalThis.addEventListener("keydown", cancelOnEscape, beforeOthers);
    globalThis.addEventListener("blur", () => letGo(null), beforeOthers);
    return () => listeners.abort();
  }, [count]);

  return shown;
}
