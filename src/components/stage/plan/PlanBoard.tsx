import { useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { climbsFrom } from "../../../lib/house/climbs.ts";
import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";
import { widthOfView } from "../field-of-view.ts";
import type { PieceMoves } from "../piece-moves.ts";
import type { PoseStore } from "../pose-store.ts";
import type { Arranging } from "./arranging.ts";
import { boundsAround, fitBeside } from "./plan-scale.ts";
import { PlanMarks } from "./PlanMarks.tsx";
import { useRoomForPlan } from "./use-room-for-plan.ts";

export type PlanBoardProps = {
  house: House;
  level: Level;
  pieces: ShownPiece[][];
  pieceMoves: PieceMoves;
  arranging: Arranging | null;
  coats: Coat[];
  units: Units;
  poses: PoseStore;
  view: RefObject<HTMLElement | null>;
  onChangeFloor: (floor: number) => void;
  onSay: (text: string) => void;
};

export function PlanBoard(props: PlanBoardProps): ReactNode {
  const { house, level, view, arranging } = props;
  const board = useRef<HTMLDivElement>(null);
  const room = useRoomForPlan(board, view);
  useFocusHeir(board, MODE_IN_USE);
  const climbs = useMemo(() => climbsFrom(house, level), [house, level]);
  const bounds = useMemo(() => boundsAround(level.placed, climbs), [level, climbs]);
  const scale = useMemo(() => room && fitBeside(room.board, room.view, bounds), [room, bounds]);
  return (
    <div ref={board} className={arranging?.coming ? "plan-board adding" : "plan-board"} tabIndex={-1}>
      {room && scale && (
        <PlanMarks
          onPlan={props}
          board={board}
          climbs={climbs}
          scale={scale}
          widthOfView={widthOfView(room.view.width / room.view.height)}
        />
      )}
    </div>
  );
}
