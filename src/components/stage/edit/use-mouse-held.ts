import { useSyncExternalStore } from "react";

import { isMouseHeld } from "../../held-mouse.ts";

export function useMouseHeld(): boolean {
  return useSyncExternalStore(watchMouse, isMouseHeld, () => false);
}

function watchMouse(onChange: () => void): () => void {
  document.addEventListener("pointerlockchange", onChange);
  return () => document.removeEventListener("pointerlockchange", onChange);
}
