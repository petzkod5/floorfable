import { useSyncExternalStore } from "react";

import type { OcclusionLevel } from "../../lib/quality.ts";
import { announce, occlusionChoice, subscribe } from "./choices.ts";
import { currentQuality } from "./use-quality.ts";

export function useAmbientOcclusion(): OcclusionLevel {
  return useSyncExternalStore(subscribe, currentLevel, () => "high");
}

export function chooseAmbientOcclusion(chosen: OcclusionLevel): void {
  occlusionChoice.set(chosen);
  announce();
}

function currentLevel(): OcclusionLevel {
  return occlusionChoice.get() ?? currentQuality();
}
