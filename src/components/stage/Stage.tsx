"use client";

import { invalidate } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import { findRoof } from "../../lib/plan/roof.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { UNDECORATED } from "./edit/editing.ts";
import type { Decorating, Editing } from "./edit/editing.ts";
import { useChoice } from "./edit/use-choice.ts";
import { onTheGround } from "./entry.ts";
import { PhotoBooth } from "./photo/PhotoBooth.tsx";
import { usePhoto } from "./photo/use-photo.ts";
import { Scene } from "./Scene.tsx";
import type { Direction } from "./seen-from.ts";
import { StageCanvas } from "./StageCanvas.tsx";
import { StageOverlay } from "./StageOverlay.tsx";
import { useFurniture } from "./use-furniture.ts";
import type { ViewMode } from "./view-mode.ts";
import type { WalkAction } from "./walk-actions.ts";

type StageProps = {
  house: House;
  floor: number | null;
  mode: ViewMode;
  units: Units;
  sun: SunSettings | null;
  furnished: boolean;
  canTakePhotos?: boolean;
  seenFrom?: Direction;
  decorating?: Decorating;
  onChangeFloor?: (floor: number) => void;
  onLeaveWalk?: () => void;
};

const SMALLEST_STAGE = 4;

export function Stage(props: StageProps): ReactNode {
  const { house, floor, mode, units, sun, furnished, decorating = UNDECORATED, onLeaveWalk } = props;
  const shown = levelOn(house, floor);
  const size = Math.max(house.width, house.depth, SMALLEST_STAGE);
  const walking = mode === "walk";
  const held = useRef(new Set<WalkAction>());
  const labels = useRef<HTMLDivElement>(null);
  const entry = useRef(onTheGround());
  const furniture = useFurniture(house, furnished);
  const live = useRef<RootState>(null);
  const photo = usePhoto(live, () => (shown && !walking ? findRoof(shown.plan) : []));
  const isPaused = photo.state.step !== "waiting";
  const editing = useChoice(isPaused ? null : decorating.editor);

  return (
    <>
      <StageCanvas live={live} size={size} isPaused={isPaused}>
        <Scene
          house={house}
          shown={shown}
          size={size}
          walking={walking}
          units={units}
          sun={sun}
          furniture={furniture}
          held={held}
          entry={entry}
          labels={labels}
          seenFrom={props.seenFrom ?? null}
          coats={decorating.coats}
          editing={editing}
          onReachFloor={(level) => props.onChangeFloor?.(house.levels.indexOf(level))}
          onLeaveWalk={isPaused ? stay : () => stepBack(editing, onLeaveWalk)}
        />
      </StageCanvas>
      <StageOverlay
        shown={shown}
        units={units}
        walking={walking}
        held={held}
        entry={entry}
        labels={labels}
        coats={decorating.coats}
        editing={editing}
      />
      {props.canTakePhotos === true && <PhotoBooth photo={photo} />}
    </>
  );
}

function levelOn({ levels, ground }: House, floor: number | null): Level | null {
  return floor === null ? null : (levels[floor] ?? ground);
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
