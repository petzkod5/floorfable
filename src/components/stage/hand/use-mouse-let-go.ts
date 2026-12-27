import { useEffect, useEffectEvent } from "react";

import { isMouseHeld } from "../../held-mouse.ts";

export function useMouseLetGo(isActive: boolean, onLetGo: () => void): void {
  const seeMouse = useEffectEvent(() => {
    if (isActive && !isMouseHeld()) {
      onLetGo();
    }
  });

  useEffect(() => {
    const listeners = new AbortController();
    document.addEventListener("pointerlockchange", () => seeMouse(), { signal: listeners.signal });
    return () => listeners.abort();
  }, []);
}
