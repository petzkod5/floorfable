import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import type { Climb } from "../../../lib/house/climbs.ts";
import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { floorFor } from "../../../lib/materials.ts";
import { misplacedOn } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { findSurfaces } from "../../../lib/plan/paint/surfaces.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { describePieces } from "./describe-plan.ts";
import { PieceMark } from "./PieceMark.tsx";
import { cornersOfSlab, lowestFirst, pathAround, pointsOf } from "./shapes.ts";
import { StairMarks } from "./StairMarks.tsx";
import { WallMarks } from "./WallMarks.tsx";

type PlanDrawingProps = {
  level: Level;
  climbs: Climb[];
  pieces: ShownPiece[];
  floor: FloorToArrange;
  coats: Coat[];
  units: Units;
};

export const PlanDrawing = memo<PlanDrawingProps>(DrawnPlan);

function DrawnPlan({ level, climbs, pieces, floor, coats, units }: PlanDrawingProps): ReactNode {
  const { plan } = level;
  const surfaces = useMemo(() => findSurfaces(plan), [plan]);
  const misplaced = useMemo(() => misplacedOn(floor), [floor]);
  const labels = useMemo(() => describePieces(level, { floor, misplaced, units }), [level, floor, misplaced, units]);
  return (
    <>
      <path className="plan-home" d={pathAround(level.cover.map((slab) => cornersOfSlab(slab)))} />
      {withKeys(level.placed.rooms, ({ name }) => name).map(({ key, item: room }) => (
        <polygon
          key={key}
          className={isOpenBelow(room) ? "plan-hole" : "plan-floor"}
          data-floor={floorFor(room.kind)}
          points={pointsOf(room.corners)}
        />
      ))}
      <StairMarks climbs={climbs} />
      {lowestFirst(pieces).map((piece) => {
        const index = pieces.indexOf(piece);
        const { id } = itemAt(floor.onShow.pieces, index);
        return (
          <PieceMark key={id} id={id} label={itemAt(labels, index)} piece={piece} isMisplaced={misplaced.has(id)} />
        );
      })}
      <WallMarks level={level} surfaces={surfaces} coats={coats} />
    </>
  );
}
