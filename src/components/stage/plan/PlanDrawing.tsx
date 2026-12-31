import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import type { Climb } from "../../../lib/house/climbs.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { findSurfaces } from "../../../lib/plan/paint/surfaces.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { AreaFloors } from "./AreaFloors.tsx";
import { FloorMarks } from "./FloorMarks.tsx";
import { PieceMarks } from "./PieceMarks.tsx";
import { cornersOfSlab, pathAround } from "./shapes.ts";
import { StairMarks } from "./StairMarks.tsx";
import { WallMarks } from "./WallMarks.tsx";

type PlanDrawingProps = {
  level: Level;
  climbs: Climb[];
  pieces: ShownPiece[];
  floor: FloorToArrange;
  coats: Coat[];
  flooring: LaidFloor[];
  units: Units;
};

export const PlanDrawing = memo<PlanDrawingProps>(DrawnPlan);

function DrawnPlan({ level, climbs, pieces, floor, coats, flooring, units }: PlanDrawingProps): ReactNode {
  const { plan } = level;
  const surfaces = useMemo(() => findSurfaces(plan), [plan]);
  return (
    <>
      <path className="plan-home" d={pathAround(level.cover.map((slab) => cornersOfSlab(slab)))} />
      <FloorMarks level={level} flooring={flooring} />
      <AreaFloors level={level} flooring={flooring} />
      <StairMarks climbs={climbs} />
      <PieceMarks level={level} pieces={pieces} floor={floor} units={units} />
      <WallMarks level={level} surfaces={surfaces} coats={coats} />
    </>
  );
}
