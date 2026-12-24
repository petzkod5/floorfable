import { useSyncExternalStore } from "react";

const NARROW = "(max-width: 700px)";

export function useNarrow(): boolean {
  return useSyncExternalStore(watch, isNarrow, () => false);
}

function watch(onChange: () => void): () => void {
  const query = globalThis.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function isNarrow(): boolean {
  return globalThis.matchMedia(NARROW).matches;
}
