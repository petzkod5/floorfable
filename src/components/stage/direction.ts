import type { ReactNode, RefObject } from "react";

import type { Spot } from "../../lib/plan/geometry.ts";
import type { Room } from "../../lib/plan/model.ts";

export type Landing = { at: Spot; heading?: number; isInstant: boolean };
export type Stance = { at: Spot; heading: number };
export type StageDirection = {
  landing: Landing | null;
  steer: RefObject<Stance | null> | null;
  extras: ReactNode;
  onPickRoom?: (room: Room) => void;
};
