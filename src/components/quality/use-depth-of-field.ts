import { useSyncExternalStore } from "react";

import type { FocusLevel } from "../../lib/quality.ts";
import { announce, focusChoice, subscribe } from "./choices.ts";

export function useDepthOfField(): FocusLevel {
  return useSyncExternalStore(subscribe, currentLevel, () => "off");
}

export function chooseDepthOfField(chosen: FocusLevel): void {
  focusChoice.set(chosen);
  announce();
}

function currentLevel(): FocusLevel {
  return focusChoice.get() ?? "off";
}
