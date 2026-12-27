import { useLayoutEffect, useMemo } from "react";

import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import { sightsOn } from "../../../lib/plan/furniture/piece-ahead.ts";
import type { Plan } from "../../../lib/plan/model.ts";
import { Sight } from "./sight.ts";

export function useSight(floor: FloorToArrange | null, plan: Plan | undefined): Sight {
  const sight = useMemo(() => new Sight(), []);
  useLayoutEffect(() => {
    if (!floor || !plan) {
      return;
    }
    sight.open(sightsOn(floor, plan));
    return () => sight.close();
  }, [sight, floor, plan]);
  return sight;
}
