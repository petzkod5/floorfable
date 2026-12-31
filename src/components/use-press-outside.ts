import { useEffect, useEffectEvent } from "react";

export function usePressOutside(inside: string, onPress: () => void): void {
  const press = useEffectEvent(({ target }: PointerEvent) => {
    if (target instanceof Element && target.closest(inside) === null) {
      onPress();
    }
  });

  useEffect(() => {
    const listeners = new AbortController();
    document.addEventListener("pointerdown", (event) => press(event), { signal: listeners.signal });
    return () => listeners.abort();
  }, []);
}
