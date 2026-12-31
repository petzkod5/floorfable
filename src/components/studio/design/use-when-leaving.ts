import { useEffect, useEffectEvent } from "react";

export function useWhenLeaving(homeId: string, leave: (homeId: string) => void): void {
  const leaveNow = useEffectEvent(leave);
  useEffect(() => {
    const letGo = (): void => leaveNow(homeId);
    globalThis.addEventListener("pagehide", letGo);
    return () => {
      globalThis.removeEventListener("pagehide", letGo);
      letGo();
    };
  }, [homeId]);
}
