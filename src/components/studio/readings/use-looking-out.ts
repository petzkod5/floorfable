import { useEffect, useRef } from "react";

import { untilNextLook } from "./next-look.ts";
import type { WaitingHomes } from "./use-waiting-homes.ts";

const OFTEN_FOR_LOOKS = 30;
const OFTEN_MS = 2000;
const SELDOM_MS = 5000;

export function useLookingOut({ refresh, looks }: WaitingHomes, situation: string, isUnderWay: boolean): void {
  const lastSituation = useRef<string | null>(null);
  const firstLook = useRef(0);

  useEffect(() => {
    if (lastSituation.current !== situation) {
      lastSituation.current = situation;
      void refresh();
    }
  }, [refresh, situation]);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const lookIfSeen = (): void => {
      if (!document.hidden) {
        void refresh();
      }
    };
    document.addEventListener("visibilitychange", lookIfSeen, { signal });
    globalThis.addEventListener("focus", lookIfSeen, { signal });
    return () => listeners.abort();
  }, [refresh]);

  useEffect(() => {
    if (!isUnderWay) {
      firstLook.current = looks;
      return;
    }
    const waiting = new AbortController();
    const isEarly = looks - firstLook.current < OFTEN_FOR_LOOKS;
    void lookLater(refresh, isEarly ? OFTEN_MS : SELDOM_MS, waiting.signal);
    return () => waiting.abort();
  }, [refresh, looks, isUnderWay]);
}

async function lookLater(refresh: () => Promise<boolean>, wait: number, signal: AbortSignal): Promise<void> {
  try {
    await untilNextLook(wait, signal);
  } catch {
    return;
  }
  await refresh();
}
