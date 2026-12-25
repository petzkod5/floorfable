import { useEffect, useState } from "react";

import type { Direction } from "../../../lib/sun.ts";

const RESTS_AFTER = 200;

export function useIsTurning(direction: Direction): boolean {
  const now = direction.join(" ");
  const [rested, setRested] = useState(now);
  useEffect(() => {
    const rest = setTimeout(() => setRested(now), RESTS_AFTER);
    return () => clearTimeout(rest);
  }, [now]);
  return rested !== now;
}
