import { useMediaQuery } from "./use-media-query.ts";

export function useIsTouch(): boolean {
  return useMediaQuery("(pointer: coarse)");
}
