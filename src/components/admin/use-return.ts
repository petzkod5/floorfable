import { useEffect } from "react";

import { whenSeenAgain } from "../when-seen-again.ts";

const LOOK_EVERY_MS = 5000;
const ASLEEP_AFTER_MS = 15_000;

export function useReturn(onReturn: () => Promise<void> | void): void {
  useEffect(() => {
    const controller = new AbortController();
    let lastLook = Date.now();
    const noteReturn = whenSeenAgain(onReturn, controller.signal);
    const timer = setInterval(() => {
      const wasAsleep = Date.now() - lastLook > ASLEEP_AFTER_MS;
      lastLook = Date.now();
      if (wasAsleep) {
        noteReturn();
      }
    }, LOOK_EVERY_MS);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [onReturn]);
}
