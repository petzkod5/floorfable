"use client";

import { useRef } from "react";
import type { ReactNode, RefObject } from "react";

import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import type { LaidFloor } from "../../lib/plan/flooring/flooring.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { SunSettings } from "../../lib/sun.ts";
import type { Areas } from "./areas/areas.ts";
import type { Destination } from "./destination.ts";
import type { Drawing } from "./draw/drawing.ts";
import type { Decorating } from "./edit/editing.ts";
import { useEditing } from "./edit/use-editing.ts";
import { useMark } from "./edit/use-mark.ts";
import { onTheGround } from "./entry.ts";
import type { Graphics } from "./graphics.ts";
import { stepBack } from "./hand/carrying.ts";
import type { FurnitureWindowControl } from "./hand/carrying.ts";
import { useCarrying } from "./hand/use-carrying.ts";
import { PhotoBooth } from "./photo/PhotoBooth.tsx";
import type { Photo } from "./photo/use-photo.ts";
import type { Arranging } from "./plan/arranging.ts";
import type { Laying } from "./plan/laying.ts";
import type { PoseStore } from "./pose-store.ts";
import { redraw } from "./redraw.ts";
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
  furnitureLoading: FurnitureLoading;
  graphics: Graphics;
  destination: Destination | null;
  photo: Photo;
  decorating: Decorating;
  flooring: LaidFloor[];
  laying: Laying | null;
  areas: Areas | null;
  arranging: Arranging | null;
  drawing: Drawing | null;
  furnitureWindow: FurnitureWindowControl;
  poses: PoseStore;
  turns: ViewTurns;
  windowTools: ReactNode;
  onChangeFloor: (floor: number) => void;
  onGoToRoom: (destination: Destination) => void;
  onLeaveWalk: () => void;
  onSay: (text: string) => void;
};

type StageRefs = Pick<SceneProps, "held" | "labels" | "entry"> & { view: RefObject<HTMLDivElement | null> };

const SMALLEST_STAGE = 4;

export function Stage(props: StageProps): ReactNode {
  const { house, floor, mode, graphics, decorating, photo, onChangeFloor, onLeaveWalk } = props;
  const { view, held, labels, entry } = useStageRefs();
  const furniture = useFurniture(house, props.furnished, props.furnitureLoading);
  const { pieceMoves, carrying } = useCarrying(props, furniture, entry);
  const isInWindow = mode === "plan";
  const editing = useEditing(decorating, photo.isOpen);
  const shown = levelOn(house, floor);
  const scene: SceneProps = {
    house,
    shown,
    size: Math.max(house.width, house.depth, SMALLEST_STAGE),
    walking: mode !== "model",
    restarts: props.restarts,
    isInWindow,
    isPaused: photo.isOpen,
    destination: props.destination,
    sun: props.sun,
    furniture,
    pieceMoves,
    carrying,
    held,
    entry,
    labels,
    coats: decorating.coats,
    flooring: props.flooring,
    editing,
    mark: useMark(editing, shown, mode === "walk"),
    poses: props.poses,
    turns: props.turns,
    onReachFloor: (level) => onChangeFloor(house.levels.indexOf(level)),
    onLeaveWalk: () => stepBack(editing, carrying, photo.isOpen ? stay : onLeaveWalk),
  };

  return (
    <>
      <div ref={view} className={isInWindow ? "view in-window" : "view"}>
        <StageCanvas graphics={graphics} live={photo.live} scene={scene} isPaused={photo.isOpen}>
          <Scene scene={scene} />
        </StageCanvas>
        {isInWindow && props.windowTools}
      </div>
      <StageOverlay
        scene={scene}
        view={view}
        mode={mode}
        units={props.units}
        has3d={graphics.trouble === null}
        floor={floor}
        arranging={props.arranging}
        drawing={props.drawing}
        laying={props.laying}
        areas={props.areas}
        onChangeFloor={onChangeFloor}
        onSay={props.onSay}
        onGoToRoom={props.onGoToRoom}
      />
      <PhotoBooth photo={photo} />
    </>
  );
}

function useStageRefs(): StageRefs {
  const view = useRef<HTMLDivElement>(null);
  const held = useRef(new Set<WalkAction>());
  const labels = useRef<HTMLDivElement>(null);
  const entry = useRef(onTheGround());
  return { view, held, labels, entry };
}

function levelOn({ levels, ground }: House, floor: number | null): Level | null {
  return floor === null ? null : (levels[floor] ?? ground);
}

function stay(): void {
  redraw();
}
