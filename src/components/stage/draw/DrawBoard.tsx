import { useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { climbsFrom } from "../../../lib/house/climbs.ts";
import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Bounds } from "../../../lib/plan/geometry.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { formatLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { boundsAround, fitBeside, viewBoxOf } from "../plan/plan-scale.ts";
import { useRoomForPlan } from "../plan/use-room-for-plan.ts";
import type { Drawing } from "./drawing.ts";
import { DrawSheet } from "./DrawSheet.tsx";
import { GRID_SQUARE } from "./grid-square.ts";
import { SheetGrid } from "./SheetGrid.tsx";
import { useDrawStroke } from "./use-draw-stroke.ts";

type DrawBoardProps = {
  house: House;
  level: Level;
  pieces: ShownPiece[];
  coats: Coat[];
  flooring: LaidFloor[];
  units: Units;
  view: RefObject<HTMLElement | null>;
  drawing: Drawing;
};

const AROUND = 2;
const AROUND_NEW_ROOM = 5;
const EMPTY_SHEET: Bounds = { left: -7, right: 7, top: -5, bottom: 5 };

export function DrawBoard(props: DrawBoardProps): ReactNode {
  const { house, level, pieces, coats, flooring, units, view, drawing } = props;
  const board = useRef<HTMLDivElement>(null);
  const room = useRoomForPlan(board, view);
  const climbs = useMemo(() => climbsFrom(house, level), [house, level]);
  const { isEmpty, traced, tool } = drawing;
  const around = tool === "room" && !isEmpty ? AROUND_NEW_ROOM : AROUND;
  const bounds = useMemo(() => {
    if (isEmpty) {
      return traced ? widen(boundsAround(traced.placed, []), around) : EMPTY_SHEET;
    }
    return widen(boundsAround(level.placed, climbs), around);
  }, [isEmpty, traced, level, climbs, around]);
  const scale = useMemo(() => room && fitBeside(room.board, room.view, bounds), [room, bounds]);
  const { draft, typed, handleDown, handleMove, handleUp, handleLeave, handleCancel } = useDrawStroke({
    board,
    scale,
    drawing,
    units,
  });
  return (
    <div
      ref={board}
      className={isEmpty ? "plan-board draw-board empty" : "plan-board draw-board"}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerLeave={handleLeave}
      onPointerCancel={handleCancel}
    >
      {scale && (
        <svg
          viewBox={viewBoxOf(scale)}
          role={isEmpty ? "img" : "group"}
          aria-label={isEmpty ? "Empty sheet" : `Plan of ${level.name}`}
        >
          <SheetGrid scale={scale} units={units} />
          {traced && <TracedFloor level={traced} />}
          <DrawSheet
            shown={{ house, level, pieces, coats, flooring, climbs }}
            board={board}
            drawing={drawing}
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

function TracedFloor({ level: { placed } }: { level: Level }): ReactNode {
  return (
    <g className="traced-floor">
      {placed.walls.map(({ start, end, thickness }) => (
        <line
          key={`${start.x},${start.z},${end.x},${end.z}`}
          x1={start.x}
          y1={start.z}
          x2={end.x}
          y2={end.z}
          strokeWidth={thickness}
        />
      ))}
    </g>
  );
}

function widen({ left, right, top, bottom }: Bounds, around: number): Bounds {
  return {
    left: left - around,
    right: right + around,
    top: top - around,
    bottom: bottom + around,
  };
}
