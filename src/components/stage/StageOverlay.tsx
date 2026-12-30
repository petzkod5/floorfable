import type { ReactNode, RefObject } from "react";

import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import type { Units } from "../../lib/plan/units.ts";
import { AreaBoard } from "./areas/AreaBoard.tsx";
import type { Areas } from "./areas/areas.ts";
import type { Destination } from "./destination.ts";
import { DrawBoard } from "./draw/DrawBoard.tsx";
import type { Drawing } from "./draw/drawing.ts";
import { ActionPicker } from "./edit/ActionPicker.tsx";
import { HandOnWalk } from "./hand/HandOnWalk.tsx";
import type { Arranging } from "./plan/arranging.ts";
import type { Laying } from "./plan/laying.ts";
import { PlanBoard } from "./plan/PlanBoard.tsx";
import { StandIn } from "./plan/StandIn.tsx";
import { RoomLabels } from "./RoomLabels.tsx";
import type { SceneProps } from "./scene-props.ts";
import { TouchPad } from "./TouchPad.tsx";
import type { ViewMode } from "./view-mode.ts";

type StageOverlayProps = {
  scene: SceneProps;
  view: RefObject<HTMLElement | null>;
  mode: ViewMode;
  units: Units;
  has3d: boolean;
  floor: number | null;
  arranging: Arranging | null;
  drawing: Drawing | null;
  laying: Laying | null;
  areas: Areas | null;
  onChangeFloor: (floor: number) => void;
  onSay: (text: string) => void;
  onGoToRoom: (destination: Destination) => void;
};
type PlanOverlayProps = Pick<
  StageOverlayProps,
  "scene" | "view" | "units" | "has3d" | "arranging" | "drawing" | "laying" | "areas" | "onChangeFloor" | "onSay"
>;

const UNFURNISHED: ShownPiece[][] = [];
const NO_PIECES: ShownPiece[] = [];

export function StageOverlay(props: StageOverlayProps): ReactNode {
  const { scene, view, mode, units, has3d, floor, onGoToRoom } = props;
  const { shown, held, entry, labels, coats, editing } = scene;
  const pickRoom = editing || floor === null ? null : (room: number): void => onGoToRoom({ floor, room });
  if (mode === "plan") {
    return (
      <PlanOverlay
        scene={scene}
        view={view}
        units={units}
        has3d={has3d}
        arranging={props.arranging}
        drawing={props.drawing}
        laying={props.laying}
        areas={props.areas}
        onChangeFloor={props.onChangeFloor}
        onSay={props.onSay}
      />
    );
  }
  if (!has3d) {
    return null;
  }
  const isWalk = mode === "walk";
  return (
    <>
      {isWalk && <TouchPad held={held} entry={entry} />}
      {!isWalk && shown && <RoomLabels ref={labels} rooms={shown.plan.rooms} units={units} onPick={pickRoom} />}
      {editing && <ActionPicker coats={coats} editing={editing} walking={isWalk} carrying={scene.carrying} />}
      {isWalk && <HandOnWalk scene={scene} view={view} />}
    </>
  );
}

function PlanOverlay(props: PlanOverlayProps): ReactNode {
  const { scene, view, units, has3d, arranging, drawing, laying, areas, onChangeFloor, onSay } = props;
  const { house, shown, furniture, pieceMoves, coats, flooring, poses } = scene;
  if (!shown) {
    return null;
  }
  const pieces = (furniture.models && furniture.pieces[house.levels.indexOf(shown)]) ?? NO_PIECES;
  if (drawing) {
    return (
      <DrawBoard
        house={house}
        level={shown}
        pieces={pieces}
        coats={coats}
        flooring={flooring}
        units={units}
        view={view}
        drawing={drawing}
      />
    );
  }
  if (areas) {
    return (
      <AreaBoard
        house={house}
        level={shown}
        pieces={pieces}
        coats={coats}
        flooring={flooring}
        units={units}
        view={view}
        areas={areas}
      />
    );
  }
  return (
    <>
      <PlanBoard
        house={house}
        level={shown}
        pieces={furniture.models ? furniture.pieces : UNFURNISHED}
        coats={coats}
        flooring={flooring}
        laying={laying}
        units={units}
        poses={poses}
        view={view}
        pieceMoves={pieceMoves}
        arranging={furniture.models ? arranging : null}
        onChangeFloor={onChangeFloor}
        onSay={onSay}
      />
      {!has3d && <StandIn scene={scene} poses={poses} />}
    </>
  );
}
