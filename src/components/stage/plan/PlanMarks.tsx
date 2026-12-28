import type { ReactNode, RefObject } from "react";

import type { Climb } from "../../../lib/house/climbs.ts";
import { tourOf } from "../../../lib/house/tour.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { CabinetNote } from "../../cabinets/CabinetNote.tsx";
import { ProductNote } from "../../stores/ProductNote.tsx";
import { PieceInHand } from "./PieceInHand.tsx";
import { viewBoxOf } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";
import type { PlanBoardProps } from "./PlanBoard.tsx";
import { PlanDrawing } from "./PlanDrawing.tsx";
import { PlanKeys } from "./PlanKeys.tsx";
import { RoomNames } from "./RoomNames.tsx";
import { useFloorFacts } from "./use-floor-facts.ts";
import { useHand } from "./use-hand.ts";
import { usePerson } from "./use-person.ts";
import { usePlanControls } from "./use-plan-controls.ts";

type PlanMarksProps = {
  onPlan: PlanBoardProps;
  board: RefObject<HTMLDivElement | null>;
  climbs: Climb[];
  scale: PlanScale;
  widthOfView: number;
};

const NOTHING: ShownPiece[] = [];

export function PlanMarks({ onPlan, board, climbs, scale, widthOfView }: PlanMarksProps): ReactNode {
  const { house, level, pieces, pieceMoves: moves, arranging, coats, units, poses, onChangeFloor, onSay } = onPlan;
  const index = house.levels.indexOf(level);
  const { floor, grounds, sightlines, toName } = useFloorFacts({ house, level, pieces, climbs, units });
  const { marker, sight, names } = usePerson({ poses, floor: index, onPlan: toName, sightlines, widthOfView, scale });
  const hand = useHand({ board, floor, index, scale, moves, arranging, level, units });
  const shown = pieces[index] ?? NOTHING;
  usePlanControls(board, {
    person: marker,
    arranging,
    tour: () => (arranging ? tourOf(level, floor, poses.get()?.room ?? null) : []),
    steering: { poses, house, level, grounds, climbs, scale, hand, onChangeFloor },
    onSay,
  });
  return (
    <>
      <PlanKeys
        name={level.name}
        rooms={toName.rooms.length}
        pieces={arranging ? shown.length : 0}
        units={units}
        viewBox={viewBoxOf(scale)}
        person={marker}
        sight={sight}
      >
        <PlanDrawing level={level} climbs={climbs} pieces={shown} floor={floor} coats={coats} units={units} />
      </PlanKeys>
      <RoomNames ref={names} rooms={toName.rooms} />
      <PieceInHand hand={hand} floor={floor} scale={scale} units={units} />
      {hand.piece?.kind === "product" && <ProductNote key={hand.piece.productId} piece={hand.piece} units={units} />}
      {arranging && hand.piece?.kind === "cabinet" && (
        <CabinetNote key={hand.piece.id} piece={hand.piece} on={{ level, floor, scale }} arranging={arranging} />
      )}
    </>
  );
}
