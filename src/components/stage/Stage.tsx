"use client";

import { Canvas, invalidate } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { UNDECORATED } from "./decorating.ts";
import type { Decorating } from "./decorating.ts";
import { onTheGround } from "./entry.ts";
import { PhotoBooth } from "./photo/PhotoBooth.tsx";
import { usePhoto } from "./photo/use-photo.ts";
import { RoomLabels } from "./RoomLabels.tsx";
import { Scene } from "./Scene.tsx";
import { FROM_ABOVE } from "./seen-from.ts";
import type { Direction } from "./seen-from.ts";
import { TouchPad } from "./TouchPad.tsx";
import { useFurniture } from "./use-furniture.ts";
import type { ViewMode } from "./view-mode.ts";
import type { WalkAction } from "./walk-actions.ts";

type StageProps = {
  plan: Plan;
  mode: ViewMode;
  units: Units;
  sun: SunSettings | null;
  furnished: boolean;
  canTakePhotos?: boolean;
  seenFrom?: Direction;
  decorating?: Decorating;
  onLeaveWalk?: () => void;
};

const SMALLEST_STAGE = 4;

export function Stage(props: StageProps): ReactNode {
  const { plan, mode, units, sun, furnished, canTakePhotos = false, onLeaveWalk } = props;
  const { seenFrom = FROM_ABOVE, decorating = UNDECORATED } = props;
  const size = Math.max(plan.width, plan.depth, SMALLEST_STAGE);
  const walking = mode === "walk";
  const held = useRef(new Set<WalkAction>());
  const labels = useRef<HTMLDivElement>(null);
  const entry = useRef(onTheGround());
  const furniture = useFurniture(plan, furnished);
  const live = useRef<RootState>(null);
  const photo = usePhoto(live, plan);
  const isPaused = photo.state.step !== "waiting";

  useEffect(() => {
    if (!isPaused) {
      invalidate();
    }
  }, [isPaused]);

  function leaveWalk(): void {
    if (!isPaused) {
      onLeaveWalk?.();
    }
  }

  return (
    <>
      <Canvas
        flat
        gl={{ antialias: false }}
        shadows="percentage"
        dpr={[1, 2]}
        frameloop={isPaused ? "never" : "demand"}
        onCreated={(state) => {
          live.current = state;
        }}
        camera={{ fov: 40, near: 0.05, far: size * 12 }}
      >
        <Scene
          plan={plan}
          size={size}
          walking={walking}
          units={units}
          sun={sun}
          furniture={furniture}
          held={held}
          entry={entry}
          labels={labels}
          seenFrom={seenFrom}
          decorating={decorating}
          onLeaveWalk={leaveWalk}
        />
      </Canvas>
      {walking ? <TouchPad held={held} entry={entry} /> : <RoomLabels ref={labels} rooms={plan.rooms} units={units} />}
      {canTakePhotos && <PhotoBooth photo={photo} />}
    </>
  );
}
