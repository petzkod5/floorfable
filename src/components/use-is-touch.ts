import { useSyncExternalStore } from "react";

const TOUCH = "(pointer: coarse)";

export function useIsTouch(): boolean {
  return useSyncExternalStore(
    watchPointer,
    () => matchMedia(TOUCH).matches,
    () => false,
  );
}

function watchPointer(onChange: () => void): () => void {
  const pointer = matchMedia(TOUCH);
  pointer.addEventListener("change", onChange);
  return () => pointer.removeEventListener("change", onChange);
}
