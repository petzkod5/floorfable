import { useMediaQuery } from "../use-media-query.ts";

export function useIsCompact(): boolean {
  return useMediaQuery("(max-width: 860px), (max-height: 560px), (pointer: coarse)");
}
