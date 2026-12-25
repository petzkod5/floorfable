import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";

import type { Climb } from "../../../lib/house/climbs.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { sightlinesOf } from "../../../lib/house/sight.ts";
import { groundsOf } from "../../../lib/house/walk-house.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { busySpotsIn, nameRooms } from "./named-rooms.ts";
import { PieceInHand } from "./PieceInHand.tsx";
import { viewBoxOf } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";
import type { PlanBoardProps } from "./PlanBoard.tsx";
import { PlanDrawing } from "./PlanDrawing.tsx";
import { RoomNames } from "./RoomNames.tsx";
import { useHand } from "./use-hand.ts";
import { usePerson } from "./use-person.ts";
import { useSteering } from "./use-steering.ts";

type PlanMarksProps = {
  onPlan: PlanBoardProps;
  board: RefObject<HTMLDivElement | null>;
  climbs: Climb[];
  scale: PlanScale;
  widthOfView: number;
};

const NOTHING: ShownPiece[] = [];

export function PlanMarks({ onPlan, board, climbs, scale, widthOfView }: PlanMarksProps): ReactNode {
  const { house, level, pieces, pieceMoves: moves, arranging, coats, units, poses, onChangeFloor } = onPlan;
  const index = house.levels.indexOf(level);
  const floor = useMemo(() => floorToArrange(house, level), [house, level]);
  const grounds = useMemo(() => groundsOf(house, pieces), [house, pieces]);
  const sightlines = useMemo(() => sightlinesOf(level), [level]);
  const rooms = useMemo(() => nameRooms(level, units), [level, units]);
  const toName = useMemo(() => ({ rooms, busy: busySpotsIn(level, climbs) }), [rooms, level, climbs]);
  const viewBox = viewBoxOf(scale);
  const { marker, sight, names } = usePerson({ poses, floor: index, onPlan: toName, sightlines, widthOfView, scale });
  const hand = useHand({ board, floor, index, scale, moves, arranging });
  useSteering(board, { poses, house, level, grounds, climbs, scale, hand, onChangeFloor });
  return (
    <>
      <svg className="plan-drawing" viewBox={viewBox} aria-hidden="true">
        <PlanDrawing level={level} climbs={climbs} pieces={pieces[index] ?? NOTHING} floor={floor} coats={coats} />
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
      <PieceInHand hand={hand} floor={floor} scale={scale} />
    </>
  );
}
