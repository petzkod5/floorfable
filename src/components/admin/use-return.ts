import { useEffect } from "react";

const LOOK_EVERY_MS = 5000;
const ASLEEP_AFTER_MS = 15_000;

export function useReturn(onReturn: () => Promise<void> | void): void {
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let lastLook = Date.now();
    const noteReturn = (): void => {
      if (!document.hidden) {
        void onReturn();
      }
    };
    const timer = setInterval(() => {
      const wasAsleep = Date.now() - lastLook > ASLEEP_AFTER_MS;
      lastLook = Date.now();
      if (wasAsleep) {
        noteReturn();
      }
    }, LOOK_EVERY_MS);
    window.addEventListener("focus", noteReturn, { signal });
    document.addEventListener("visibilitychange", noteReturn, { signal });
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [onReturn]);
}
