import { useSyncExternalStore } from "react";

export function useIsAwake(): boolean {
  return useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
}

function neverChanges(): () => boolean {
  return () => true;
}
