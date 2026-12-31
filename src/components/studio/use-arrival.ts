import { useEffect, useEffectEvent, useRef, useState } from "react";

import { hasCrashed } from "../crash/crashed-fables.ts";

type ArrivalOptions = { wanted: string | null; open: (id: string) => Promise<boolean>; onMissed: () => void };

export function useArrival({ wanted, open, onMissed }: ArrivalOptions): boolean {
  const [isArriving, setIsArriving] = useState(wanted !== null);
  const hasStarted = useRef(false);

  const arrive = useEffectEvent(async (id: string): Promise<void> => {
    if (hasCrashed(id) || !(await open(id))) {
      onMissed();
    }
    setIsArriving(false);
  });

  useEffect(() => {
    if (wanted !== null && !hasStarted.current) {
      hasStarted.current = true;
      void arrive(wanted);
    }
  }, [wanted]);

  return isArriving;
}
