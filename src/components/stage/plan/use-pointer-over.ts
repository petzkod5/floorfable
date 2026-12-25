import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";

type PointerOver = {
  onMove: (event: PointerEvent | null) => void;
  onPress: (isPressed: boolean) => void;
  onRelease: (isMoreWanted: boolean) => void;
};

export function usePointerOver(
  board: RefObject<HTMLElement | null>,
  { onMove, onPress, onRelease }: PointerOver,
): void {
  const move = useEffectEvent((event: PointerEvent) => {
    if (canArrange(event)) {
      onMove(event);
    }
  });
  const press = useEffectEvent((event: PointerEvent) => {
    if (canArrange(event) && isPlainPress(event)) {
      onMove(event);
      onPress(true);
    }
  });
  const release = useEffectEvent((event: PointerEvent) => {
    if (canArrange(event) && event.button === 0) {
      onRelease(event.shiftKey);
    }
  });
  const leave = useEffectEvent(() => {
    onPress(false);
    onMove(null);
  });

  useEffect(() => {
    const { current } = board;
    const listeners = new AbortController();
    const { signal } = listeners;
    current?.addEventListener("pointermove", (event) => move(event), { signal });
    current?.addEventListener("pointerdown", (event) => press(event), { signal });
    current?.addEventListener("pointerup", (event) => release(event), { signal });
    current?.addEventListener("pointerleave", () => leave(), { signal });
    current?.addEventListener("pointercancel", () => leave(), { signal });
    return () => listeners.abort();
  }, [board]);
}

export function canArrange({ pointerType }: PointerEvent): boolean {
  return pointerType !== "touch";
}

export function isPlainPress({ button, ctrlKey }: PointerEvent): boolean {
  return button === 0 && !ctrlKey;
}
