import { invalidate, useFrame } from "@react-three/fiber";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import { nextRise, RISE_SECONDS } from "../../lib/plan/rise.ts";
import { prefersStillness } from "./prefers-stillness.ts";
import type { RiseRef } from "./rise.ts";

const BEFORE_OTHERS = -1;

export function RiseClock({ plan, rise, isStill }: { plan: Plan; rise: RiseRef; isStill: boolean }): ReactNode {
  function secondsAfter(delta: number): number {
    if (isStill || prefersStillness()) {
      return RISE_SECONDS;
    }
    return rise.current.plan === plan ? nextRise(rise.current.seconds, delta) : 0;
  }

  useFrame((_, delta) => {
    if (rise.current.plan === plan && rise.current.seconds === RISE_SECONDS) {
      return;
    }
    const seconds = secondsAfter(delta);
    rise.current = { plan, seconds };
    if (seconds < RISE_SECONDS) {
      invalidate();
    }
  }, BEFORE_OTHERS);

  return null;
}
