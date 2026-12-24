import { useCallback, useState } from "react";

import { useRedrawOnResume } from "../use-redraw-on-resume.ts";

type Frameloop = { frameloop: "never" | "demand"; showHome: () => void };

export function useFrameloop(isPaused: boolean): Frameloop {
  const [isReady, setIsReady] = useState(false);
  const isStill = isPaused || !isReady;
  useRedrawOnResume(isStill);
  return { frameloop: isStill ? "never" : "demand", showHome: useCallback(() => setIsReady(true), []) };
}
