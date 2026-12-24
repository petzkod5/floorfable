"use client";

import { Canvas, invalidate } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode, Ref } from "react";

import type { Arrangement } from "../../lib/arrangement.ts";
import type { Plan } from "../../lib/plan/model.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import type { StageDirection } from "./direction.ts";
import { UNDECORATED } from "./edit/editing.ts";
import type { Decorating, Editing } from "./edit/editing.ts";
import { useChoice } from "./edit/use-choice.ts";
import { onTheGround } from "./entry.ts";
import { PhotoBooth } from "./photo/PhotoBooth.tsx";
import type { Booth } from "./photo/PhotoBooth.tsx";
import { usePhoto } from "./photo/use-photo.ts";
import { Scene } from "./Scene.tsx";
import { FROM_ABOVE } from "./seen-from.ts";
import type { Direction } from "./seen-from.ts";
import { StageOverlay } from "./StageOverlay.tsx";
import { useFurniture } from "./use-furniture.ts";
import { useRedrawOnResume } from "./use-redraw-on-resume.ts";
import type { ViewMode } from "./view-mode.ts";
import type { WalkAction } from "./walk-actions.ts";

type StageProps = {
  plan: Plan;
  arrangement?: Arrangement | null;
  mode: ViewMode;
  units: Units;
  sun: SunSettings | null;
  furnished: boolean;
  canTakePhotos?: boolean;
  seenFrom?: Direction;
  decorating?: Decorating;
  direction?: StageDirection;
  booth?: Ref<Booth>;
  onLeaveWalk?: () => void;
};

const SMALLEST_STAGE = 4;

export function Stage(props: StageProps): ReactNode {
  const { plan, arrangement = null, mode, units, sun, furnished, onLeaveWalk } = props;
  const { canTakePhotos = false, seenFrom = FROM_ABOVE, decorating = UNDECORATED } = props;
  const { direction, booth } = props;
  const size = Math.max(plan.width, plan.depth, SMALLEST_STAGE);
  const walking = mode === "walk";
  const held = useRef(new Set<WalkAction>());
  const labels = useRef<HTMLDivElement>(null);
  const entry = useRef(onTheGround());
  const furniture = useFurniture(plan, arrangement, furnished);
  const live = useRef<RootState>(null);
  const photo = usePhoto(live, plan);
  const isPaused = photo.state.step !== "waiting";
  const editing = useChoice(isPaused ? null : decorating.editor);

  useRedrawOnResume(isPaused);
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
          coats={decorating.coats}
          editing={editing}
          direction={direction}
          onLeaveWalk={isPaused ? stay : () => stepBack(editing, onLeaveWalk)}
        />
      </Canvas>
      <StageOverlay
        plan={plan}
        units={units}
        walking={walking}
        held={held}
        entry={entry}
        labels={labels}
        coats={decorating.coats}
        editing={editing}
        direction={direction}
      />
      {canTakePhotos && <PhotoBooth photo={photo} booth={booth} />}
    </>
  );
}

function stay(): void {
  invalidate();
}

function stepBack(editing: Editing | null, onLeaveWalk?: () => void): void {
  if (editing?.editor.paint) {
    editing.editor.onPutAway();
  } else {
    onLeaveWalk?.();
  }
}
