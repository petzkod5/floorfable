import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";

import type { Level } from "../../../lib/house/level.ts";
import type { Point } from "../../../lib/plan/path.ts";
import { EYE_HEIGHT } from "../../../lib/plan/walk.ts";
import type { EntryRef } from "../entry.ts";
import type { Look } from "../look.ts";
import type { Carrying } from "./carrying.ts";

type Walking = { floor: Level; at: RefObject<Point>; look: RefObject<Look>; entry: EntryRef };

const AFTER_THE_CAMERA = -0.8;

export function useHandAhead(
  { hand, sight }: Pick<Carrying, "hand" | "sight">,
  { floor, at, look, entry }: Walking,
): void {
  useFrame(() => {
    if (entry.current.progress < 1) {
      sight.look(null);
      return;
    }
    const { x, y, z } = at.current;
    const gaze = { person: { x, z }, eye: y - floor.base + EYE_HEIGHT, ...look.current };
    hand.aim(gaze);
    sight.look(gaze);
  }, AFTER_THE_CAMERA);
}
