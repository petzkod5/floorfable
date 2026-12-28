import { useIsAwake } from "../../use-is-awake.ts";

export function useIsApple(): boolean {
  return useIsAwake() && /Mac|iPhone|iPad/u.test(navigator.userAgent);
}
