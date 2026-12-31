import { useLayoutEffect, useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { climbsFrom } from "../../../lib/house/climbs.ts";
import { formatLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { DrawnFloor } from "../draw/DrawSheet.tsx";
import { GRID_SQUARE } from "../draw/grid-square.ts";
import { SheetGrid } from "../draw/SheetGrid.tsx";
import { widen } from "../draw/widen.ts";
import { boundsAround, fitBeside, viewBoxOf } from "../plan/plan-scale.ts";
import { useRoomForPlan } from "../plan/use-room-for-plan.ts";
import { focusOnArea } from "./areas.ts";
import type { Areas } from "./areas.ts";
import { AreaSheet } from "./AreaSheet.tsx";
import { useAreaStroke } from "./use-area-stroke.ts";

type AreaBoardProps = Omit<DrawnFloor, "climbs"> & {
  units: Units;
  view: RefObject<HTMLElement | null>;
  areas: Areas;
};

const AROUND = 1;

export function AreaBoard({ units, view, areas, ...floor }: AreaBoardProps): ReactNode {
  const { house, level } = floor;
  const board = useRef<HTMLDivElement>(null);
  const room = useRoomForPlan(board, view);
  const climbs = useMemo(() => climbsFrom(house, level), [house, level]);
  const bounds = useMemo(() => widen(boundsAround(level.placed, climbs), AROUND), [level, climbs]);
  const scale = useMemo(() => room && fitBeside(room.board, room.view, bounds), [room, bounds]);
  const { draft, typed, ...handlers } = useAreaStroke({ board, scale, areas, units });
  useFocusOnAdded(board, areas);
  return (
    <div
      ref={board}
      className="plan-board draw-board area-board"
      data-tool={areas.tool}
      onPointerDown={handlers.handleDown}
      onPointerMove={handlers.handleMove}
      onPointerUp={handlers.handleUp}
      onPointerLeave={handlers.handleLeave}
      onPointerCancel={handlers.handleCancel}
    >
      {scale && (
        <svg viewBox={viewBoxOf(scale)} role="group" aria-label={`Plan of ${level.name}`}>
          <SheetGrid scale={scale} units={units} />
          <AreaSheet
            shown={{ ...floor, climbs }}
            board={board}
            areas={areas}
            draft={draft}
            typed={typed}
            units={units}
            pixelsPerMeter={scale.pixelsPerMeter}
          />
        </svg>
      )}
      <p className="sheet-scale">One square is {formatLength(GRID_SQUARE[units], units)}</p>
    </div>
  );
}

function useFocusOnAdded(board: RefObject<HTMLElement | null>, { added }: Areas): void {
  const seen = useRef(added);
  useLayoutEffect(() => {
    if (added !== null && added !== seen.current) {
      focusOnArea(board.current, added);
    }
    seen.current = added;
  }, [board, added]);
}
