import { useFrame } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import type { RefObject } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import type { EntryRef } from "./entry.ts";
import type { Look } from "./look.ts";
import type { PoseStore } from "./pose-store.ts";

type Walking = {
  house: House;
  at: RefObject<Spot>;
  look: RefObject<Look>;
  level: RefObject<Level>;
  entry: EntryRef;
};

const JUST_AFTER_WALKER = -0.9;

export function usePoseReport(poses: PoseStore | undefined, { house, at, look, level, entry }: Walking): void {
  useLayoutEffect(() => poses?.clear(), [poses]);

  useFrame(() => {
    if (entry.current.progress === 1) {
      const { x, z } = at.current;
      const floor = house.levels.indexOf(level.current);
      poses?.moveTo(house, { x, z, heading: look.current.heading, floor });
    }
  }, JUST_AFTER_WALKER);
}
