import { useLayoutEffect, useMemo, useRef } from "react";

import { createNudge } from "./nudge.ts";
import type { Nudging } from "./nudge.ts";
import { useStepKeys } from "./use-step-keys.ts";

const PAUSE = 600;
const PAUSE_IN_BAD_PLACE = 1200;

export function useNudge(nudging: Nudging): void {
  const nudge = useMemo(() => createNudge(), []);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useLayoutEffect(() => nudge.forgetOutdated());

  function settle(): void {
    clearTimeout(timer.current);
    nudge.settle(nudging);
  }

  useStepKeys(nudging.piece !== null, {
    onStep: (by, isRepeat) => {
      clearTimeout(timer.current);
      nudge.step(nudging, by, isRepeat);
    },
    onPause: () => {
      clearTimeout(timer.current);
      const isGood = nudging.control.hold.current?.isGood() !== false;
      timer.current = setTimeout(settle, isGood ? PAUSE : PAUSE_IN_BAD_PLACE);
    },
    onOther: settle,
  });
}
