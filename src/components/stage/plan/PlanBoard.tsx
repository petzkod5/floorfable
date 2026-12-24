import { useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { climbsFrom } from "../../../lib/house/climbs.ts";
import type { Climb } from "../../../lib/house/climbs.ts";
import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import { sightlinesOf } from "../../../lib/house/sight.ts";
import { groundsOf } from "../../../lib/house/walk-house.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { widthOfView } from "../field-of-view.ts";
import type { PoseStore } from "../pose-store.ts";
import { busySpotsIn, nameRooms } from "./named-rooms.ts";
import { boundsAround, fitBeside, viewBoxOf } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";
import { PlanDrawing } from "./PlanDrawing.tsx";
import { RoomNames } from "./RoomNames.tsx";
import { usePerson } from "./use-person.ts";
import { useRoomForPlan } from "./use-room-for-plan.ts";
import { useSteering } from "./use-steering.ts";

type PlanBoardProps = {
  house: House;
  level: Level;
  pieces: ShownPiece[][];
  coats: Coat[];
  units: Units;
  poses: PoseStore;
  view: RefObject<HTMLElement | null>;
  onChangeFloor: (floor: number) => void;
};
type MarksProps = Omit<PlanBoardProps, "view"> & {
  board: RefObject<HTMLDivElement | null>;
  climbs: Climb[];
  scale: PlanScale;
  aspect: number;
};

const NOTHING: ShownPiece[] = [];

export function PlanBoard(props: PlanBoardProps): ReactNode {
  const { house, level, pieces, coats, units, poses, view, onChangeFloor } = props;
  const board = useRef<HTMLDivElement>(null);
  const room = useRoomForPlan(board, view);
  const climbs = useMemo(() => climbsFrom(house, level), [house, level]);
  const bounds = useMemo(() => boundsAround(level.placed, climbs), [level, climbs]);
  const scale = useMemo(() => room && fitBeside(room.board, room.view, bounds), [room, bounds]);
  return (
    <div ref={board} className="plan-board" role="group" aria-label={`Plan of ${level.name}`}>
      {room && scale && (
        <PlanMarks
          house={house}
          level={level}
          pieces={pieces}
          coats={coats}
          units={units}
          poses={poses}
          board={board}
          climbs={climbs}
          scale={scale}
          aspect={room.view.width / room.view.height}
          onChangeFloor={onChangeFloor}
        />
      )}
    </div>
  );
}

function PlanMarks(props: MarksProps): ReactNode {
  const { house, level, pieces, coats, units, poses, board, climbs, scale, aspect, onChangeFloor } = props;
  const floor = house.levels.indexOf(level);
  const grounds = useMemo(() => groundsOf(house, pieces), [house, pieces]);
  const sightlines = useMemo(() => sightlinesOf(level), [level]);
  const rooms = useMemo(() => nameRooms(level, units), [level, units]);
  const onPlan = useMemo(() => ({ rooms, busy: busySpotsIn(level, climbs) }), [rooms, level, climbs]);
  const viewBox = viewBoxOf(scale);
  const { marker, sight, names } = usePerson({
    poses,
    floor,
    onPlan,
    sightlines,
    widthOfView: widthOfView(aspect),
    scale,
  });
  useSteering(board, { poses, house, level, grounds, climbs, scale, onChangeFloor });
  return (
    <>
      <svg className="plan-drawing" viewBox={viewBox} aria-hidden="true">
        <PlanDrawing level={level} climbs={climbs} pieces={pieces[floor] ?? NOTHING} coats={coats} />
      </svg>
      <svg className="plan-sight" viewBox={viewBox} aria-hidden="true">
        <polygon ref={sight} />
      </svg>
      <RoomNames ref={names} rooms={rooms} />
      <div ref={marker} className="person" hidden>
        <span className="person-arm" />
        <span className="person-handle" data-grab="turn" />
        <span className="person-body" data-grab="person" />
      </div>
    </>
  );
}
