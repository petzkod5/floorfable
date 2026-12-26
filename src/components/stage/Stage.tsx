"use client";

import { invalidate } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ReactNode } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import type { Destination } from "./destination.ts";
import type { Decorating, Editing } from "./edit/editing.ts";
import { useEditing } from "./edit/use-editing.ts";
import { useMark } from "./edit/use-mark.ts";
import { onTheGround } from "./entry.ts";
import type { Graphics } from "./graphics.ts";
import { PhotoBooth } from "./photo/PhotoBooth.tsx";
import type { Photo } from "./photo/use-photo.ts";
import { createPieceMoves } from "./piece-moves.ts";
import type { Arranging } from "./plan/arranging.ts";
import type { PoseStore } from "./pose-store.ts";
import type { SceneProps } from "./scene-props.ts";
import { Scene } from "./Scene.tsx";
import { StageCanvas } from "./StageCanvas.tsx";
import { StageOverlay } from "./StageOverlay.tsx";
import { useFurniture } from "./use-furniture.ts";
import type { FurnitureLoading } from "./use-furniture.ts";
import type { ViewMode } from "./view-mode.ts";
import type { ViewTurns } from "./view-turns.ts";
import type { WalkAction } from "./walk-actions.ts";

type StageProps = {
  house: House;
  floor: number | null;
  mode: ViewMode;
  restarts: number;
  units: Units;
  sun: SunSettings | null;
  furnished: boolean;
  furnitureLoading?: FurnitureLoading;
  graphics: Graphics;
  destination?: Destination | null;
  photo?: Photo;
  decorating?: Decorating;
  arranging?: Arranging | null;
  poses?: PoseStore;
  turns?: ViewTurns;
  windowTools?: ReactNode;
  onChangeFloor?: (floor: number) => void;
  onGoToRoom?: (destination: Destination) => void;
  onLeaveWalk?: () => void;
};

const SMALLEST_STAGE = 4;
const UNPAINTED: Coat[] = [];

export function Stage(props: StageProps): ReactNode {
  const { house, floor, mode, units, graphics, decorating, photo, onLeaveWalk } = props;
  const isInWindow = mode === "plan";
  const view = useRef<HTMLDivElement>(null);
  const held = useRef(new Set<WalkAction>());
  const labels = useRef<HTMLDivElement>(null);
  const entry = useRef(onTheGround());
  const furniture = useFurniture(house, props.furnished, props.furnitureLoading ?? null);
  const pieceMoves = useMemo(() => createPieceMoves(), []);
  const isPaused = photo?.isOpen === true;
  const size = Math.max(house.width, house.depth, SMALLEST_STAGE);
  const editing = useEditing(decorating, isPaused);
  const changeFloor = (next: number): void => props.onChangeFloor?.(next);
  const shown = levelOn(house, floor);
  const scene: SceneProps = {
    house,
    shown,
    size,
    walking: mode !== "model",
    restarts: props.restarts,
    isInWindow,
    destination: props.destination ?? null,
    sun: props.sun,
    furniture,
    pieceMoves,
    held,
    entry,
    labels,
    coats: coatsOn(decorating),
    editing,
    mark: useMark(editing, shown, mode === "walk"),
    poses: props.poses,
    turns: props.turns,
    onReachFloor: (level) => changeFloor(house.levels.indexOf(level)),
    onLeaveWalk: () => stepBack(editing, isPaused ? stay : onLeaveWalk),
  };

  return (
    <>
      <div ref={view} className={isInWindow ? "view in-window" : "view"}>
        <StageCanvas graphics={graphics} live={photo?.live ?? null} scene={scene} isPaused={isPaused}>
          <Scene scene={scene} />
        </StageCanvas>
        {isInWindow && props.windowTools}
      </div>
      <StageOverlay
        scene={scene}
        view={view}
        mode={mode}
        units={units}
        has3d={graphics.trouble === null}
        floor={floor}
        arranging={props.arranging ?? null}
        onChangeFloor={changeFloor}
        onGoToRoom={props.onGoToRoom}
      />
      {photo && <PhotoBooth photo={photo} />}
    </>
  );
}

function coatsOn(decorating: Decorating | undefined): Coat[] {
  return decorating?.coats ?? UNPAINTED;
}

function levelOn({ levels, ground }: House, floor: number | null): Level | null {
  return floor === null ? null : (levels[floor] ?? ground);
}

function stay(): void {
  invalidate();
}

function stepBack(editing: Editing | null, onLeaveWalk?: () => void): void {
  if (editing?.editor.isOn === true) {
    editing.editor.onPutAway();
  } else {
    onLeaveWalk?.();
  }
}
