import { useSyncExternalStore } from "react";

export function useIsApple(): boolean {
  return useSyncExternalStore(neverChanges, isApple, () => false);
}

function neverChanges(): () => boolean {
  return () => true;
}

function isApple(): boolean {
  return /Mac|iPhone|iPad/u.test(navigator.userAgent);
}
