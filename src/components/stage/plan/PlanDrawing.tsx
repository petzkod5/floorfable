import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import type { Climb } from "../../../lib/house/climbs.ts";
import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { floorFor } from "../../../lib/materials.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { findSurfaces } from "../../../lib/plan/paint/surfaces.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { PieceMark } from "./PieceMark.tsx";
import { cornersOfSlab, pathAround, pointsOf } from "./shapes.ts";
import { StairMarks } from "./StairMarks.tsx";
import { WallMarks } from "./WallMarks.tsx";

type PlanDrawingProps = { level: Level; climbs: Climb[]; pieces: ShownPiece[]; coats: Coat[] };

export const PlanDrawing = memo<PlanDrawingProps>(DrawnPlan);

function DrawnPlan({ level, climbs, pieces, coats }: PlanDrawingProps): ReactNode {
  const surfaces = useMemo(() => findSurfaces(level.plan), [level]);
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
      {withKeys(pieces, ({ type }) => type).map(({ key, item: piece }) => (
        <PieceMark key={key} piece={piece} />
      ))}
      <WallMarks level={level} surfaces={surfaces} coats={coats} />
    </>
  );
}
