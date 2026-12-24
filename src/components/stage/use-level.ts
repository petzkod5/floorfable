import { useThree } from "@react-three/fiber";
import { useEffectEvent, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import type { LiftRef } from "./lift.ts";
import { redrawShadows } from "./redraw-shadows.ts";

type LevelUnderfoot = {
  level: RefObject<Level>;
  settleOn: (next: Level) => void;
  reach: (next: Level) => void;
};
type LevelOptions = { house: House; lift: LiftRef; onReachFloor: (level: Level) => void };

export function useLevel({ house, lift, onReachFloor }: LevelOptions): LevelUnderfoot {
  const get = useThree((state) => state.get);
  const level = useRef(house.ground);

  const comeDown = useEffectEvent(() => {
    level.current = house.ground;
    lift.current.height = 0;
  });
  useLayoutEffect(() => () => comeDown(), []);

  function settleOn(next: Level): void {
    level.current = next;
    lift.current.height = -next.base;
    redrawShadows(get().scene);
  }

  return {
    level,
    settleOn,
    reach: (next) => {
      settleOn(next);
      onReachFloor(next);
    },
  };
}
