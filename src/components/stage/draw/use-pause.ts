import { useEffect, useEffectEvent } from "react";

const PAUSE = 600;

export function usePause(gathered: object | null, settle: () => void): void {
  const settleLater = useEffectEvent(settle);
  useEffect(() => {
    if (!gathered) {
      return;
    }
    const timer = setTimeout(() => settleLater(), PAUSE);
    return () => clearTimeout(timer);
  }, [gathered]);
}
