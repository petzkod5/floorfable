import { invalidate } from "@react-three/fiber";
import { useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";

import { planArrival, planLanding } from "../../lib/plan/entrance.ts";
import type { Arrival } from "../../lib/plan/entrance.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import type { Surroundings } from "../../lib/plan/surroundings.ts";
import { step } from "../../lib/plan/walk.ts";
import type { Barrier } from "../../lib/plan/walk.ts";
import type { Landing, Stance } from "./direction.ts";
import type { Look } from "./look.ts";

type Body = { at: RefObject<Spot>; look: RefObject<Look> };
type Landed = Body & { start: Arrival };

export function useLanding(landing: Landing | null, surroundings: Surroundings): Landed {
  const start = useMemo(
    () => (landing ? planLanding(landing, surroundings) : planArrival(surroundings)),
    [landing, surroundings],
  );
  const at = useRef<Spot>(start.at);
  const look = useRef<Look>({ heading: start.heading, pitch: 0 });
  const landed = useRef(landing);
  const land = useEffectEvent(() => {
    at.current = start.at;
    look.current = { heading: start.heading, pitch: 0 };
    invalidate();
  });

  useLayoutEffect(() => {
    if (landed.current !== landing) {
      landed.current = landing;
      land();
    }
  }, [landing]);

  return { start, at, look };
}

export function takeStance(steer: RefObject<Stance | null> | null, { at, look }: Body, barriers: Barrier[]): void {
  const stance = steer?.current;
  if (steer && stance) {
    at.current = step(stance.at, { x: 0, z: 0 }, barriers);
    look.current.heading = stance.heading;
    steer.current = null;
  }
}
