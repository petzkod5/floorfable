import { useSyncExternalStore } from "react";

export function useMouseHeld(): boolean {
  return useSyncExternalStore(watchMouse, isMouseHeld, () => false);
}

function watchMouse(onChange: () => void): () => void {
  document.addEventListener("pointerlockchange", onChange);
  return () => document.removeEventListener("pointerlockchange", onChange);
}

function isMouseHeld(): boolean {
  return document.pointerLockElement !== null;
}
