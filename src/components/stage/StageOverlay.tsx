import type { ReactNode, RefObject } from "react";

import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { Destination } from "./destination.ts";
import { ActionPicker } from "./edit/ActionPicker.tsx";
import { PlanBoard } from "./plan/PlanBoard.tsx";
import { RoomLabels } from "./RoomLabels.tsx";
import type { SceneProps } from "./scene-props.ts";
import { TouchPad } from "./TouchPad.tsx";
import type { ViewMode } from "./view-mode.ts";

type StageOverlayProps = {
  scene: SceneProps;
  view: RefObject<HTMLElement | null>;
  mode: ViewMode;
  units: Units;
  floor: number | null;
  onChangeFloor: (floor: number) => void;
  onGoToRoom: ((destination: Destination) => void) | undefined;
};
type PlanOverlayProps = Pick<StageOverlayProps, "scene" | "view" | "units" | "onChangeFloor">;

const UNFURNISHED: ShownPiece[][] = [];

export function StageOverlay(props: StageOverlayProps): ReactNode {
  const { scene, view, mode, units, floor, onChangeFloor, onGoToRoom } = props;
  const { shown, held, entry, labels, coats, editing } = scene;
  const pickRoom =
    editing || floor === null || !onGoToRoom ? null : (room: number): void => onGoToRoom({ floor, room });
  if (mode === "plan") {
    return <PlanOverlay scene={scene} view={view} units={units} onChangeFloor={onChangeFloor} />;
  }
  const isWalk = mode === "walk";
  return (
    <>
      {isWalk && <TouchPad held={held} entry={entry} />}
      {!isWalk && shown && <RoomLabels ref={labels} rooms={shown.plan.rooms} units={units} onPick={pickRoom} />}
      {editing && <ActionPicker coats={coats} editing={editing} walking={isWalk} />}
    </>
  );
}

function PlanOverlay({ scene, view, units, onChangeFloor }: PlanOverlayProps): ReactNode {
  const { house, shown, furniture, coats, poses } = scene;
  return (
    shown &&
    poses && (
      <PlanBoard
        house={house}
        level={shown}
        pieces={furniture.models ? furniture.pieces : UNFURNISHED}
        coats={coats}
        units={units}
        poses={poses}
        view={view}
        onChangeFloor={onChangeFloor}
      />
    )
  );
}
