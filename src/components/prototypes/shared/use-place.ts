import { invalidate } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Plan, Room } from "../../../lib/plan/model.ts";
import type { Barrier } from "../../../lib/plan/walk.ts";
import { mostOpenSpot } from "../../../lib/plan/walk.ts";
import type { Landing, Stance } from "../../stage/direction.ts";
import { createPoseStore } from "../../stage/pose-store.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import type { ViewMode } from "../../stage/view-mode.ts";

export type Standing = {
  mode: ViewMode;
  isWalking: boolean;
  landing: Landing | null;
  steer: RefObject<Stance | null>;
  poses: PoseStore;
  walkIn: () => void;
  walkTo: (spot: Spot, heading?: number) => void;
  walkInto: (room: Room) => void;
  steerTo: (stance: Stance) => void;
  leave: () => void;
};
type Starting = { plan: Plan; barriers: Barrier[]; room: string | null; heading?: number };

export function usePlace({ plan, barriers, room, heading }: Starting): Standing {
  const [landing, setLanding] = useState<Landing | null>(() => {
    const first = plan.rooms.find(({ name }) => name === room);
    return first ? landingIn(first, heading) : null;
  });
  const [mode, setMode] = useState<ViewMode>(room === null ? "model" : "walk");
  const steer = useRef<Stance | null>(null);
  const poses = useMemo(() => createPoseStore(), []);

  function landingIn({ corners }: Room, facing?: number): Landing {
    const at = mostOpenSpot(corners, plan, barriers);
    return { at, isInstant: true, ...(facing !== undefined && { heading: facing }) };
  }

  function land(next: Landing | null): void {
    setLanding(next && { ...next, isInstant: mode === "walk" });
    setMode("walk");
  }

  return {
    mode,
    isWalking: mode === "walk",
    landing,
    steer,
    poses,
    walkIn: () => land(null),
    walkTo: (at, facing) => land({ at, isInstant: true, ...(facing !== undefined && { heading: facing }) }),
    walkInto: (next) => land(landingIn(next)),
    steerTo: (stance) => {
      steer.current = stance;
      invalidate();
    },
    leave: () => setMode("model"),
  };
}
