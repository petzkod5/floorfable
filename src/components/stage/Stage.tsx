"use client";

import { invalidate } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import type { Destination } from "./destination.ts";
import type { Decorating, Editing } from "./edit/editing.ts";
import { useEditing } from "./edit/use-editing.ts";
import { onTheGround } from "./entry.ts";
import { PhotoBooth } from "./photo/PhotoBooth.tsx";
import type { Photo } from "./photo/use-photo.ts";
import type { PoseStore } from "./pose-store.ts";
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
  destination?: Destination | null;
  photo?: Photo;
  seenFrom?: Direction;
  decorating?: Decorating;
  poses?: PoseStore;
  onChangeFloor?: (floor: number) => void;
  onGoToRoom?: (destination: Destination) => void;
  onLeaveWalk?: () => void;
};

const SMALLEST_STAGE = 4;
const UNPAINTED: Coat[] = [];

export function Stage(props: StageProps): ReactNode {
  const { house, floor, mode, units, sun, furnished, decorating, photo, onLeaveWalk } = props;
  const shown = levelOn(house, floor);
  const size = Math.max(house.width, house.depth, SMALLEST_STAGE);
  const walking = mode === "walk";
  const held = useRef(new Set<WalkAction>());
  const labels = useRef<HTMLDivElement>(null);
  const entry = useRef(onTheGround());
  const furniture = useFurniture(house, furnished);
  const isPaused = photo?.isOpen === true;
  const editing = useEditing(decorating, isPaused);
  const coats = decorating?.coats ?? UNPAINTED;

  return (
    <>
      <StageCanvas live={photo?.live ?? null} size={size} isPaused={isPaused}>
        <Scene
          house={house}
          shown={shown}
          size={size}
          walking={walking}
          destination={props.destination ?? null}
          sun={sun}
          furniture={furniture}
          held={held}
          entry={entry}
          labels={labels}
          seenFrom={props.seenFrom ?? null}
          coats={coats}
          editing={editing}
          poses={props.poses}
          onReachFloor={(level) => props.onChangeFloor?.(house.levels.indexOf(level))}
          onLeaveWalk={() => stepBack(editing, isPaused ? stay : onLeaveWalk)}
        />
      </StageCanvas>
      <StageOverlay
        shown={shown}
        units={units}
        walking={walking}
        held={held}
        entry={entry}
        labels={labels}
        coats={coats}
        editing={editing}
        floor={floor}
        onGoToRoom={props.onGoToRoom}
      />
      {photo && <PhotoBooth photo={photo} />}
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
