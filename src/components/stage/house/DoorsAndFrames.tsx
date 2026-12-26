import { useMemo } from "react";
import type { ReactNode } from "react";

import type { House } from "../../../lib/house/house.ts";
import type { Hole, Level } from "../../../lib/house/level.ts";
import { moved } from "../../../lib/house/move-plan.ts";
import { standingDoors } from "../../../lib/house/standing-doors.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import type { Aiming } from "../edit/use-aiming.ts";
import type { RiseRef } from "../rise.ts";
import { framesOf, inOrderOf, partsOfDoors } from "../woodwork-geometry.ts";
import { Woodwork } from "../Woodwork.tsx";

type DoorsAndFramesProps = {
  level: Level;
  stairs: House["stairs"];
  pieces: ShownPiece[];
  rise: RiseRef;
  coats: Coat[];
  aiming: Aiming;
};

export function DoorsAndFrames({ level, stairs, pieces, rise, coats, aiming }: DoorsAndFramesProps): ReactNode {
  const { plan, storey, holes, shift } = level;
  const frames = useMemo(
    () => framesOf(storey, { walls: plan.walls, floorOpenings: openingsIndoors(holes, shift) }),
    [plan, storey, holes, shift],
  );
  const standing = useMemo(() => standingDoors({ level, stairs, pieces }), [level, stairs, pieces]);
  const doors = useMemo(() => inOrderOf(plan.walls, partsOfDoors(standing)), [plan, standing]);
  return [frames, doors].map((parts, index) => (
    <Woodwork
      key={index === 0 ? "frames" : "doors"}
      walls={plan.walls}
      parts={parts}
      rise={rise}
      coats={coats}
      aiming={aiming}
    />
  ));
}

function openingsIndoors(holes: Hole[], { x, z }: Spot): Spot[][] {
  return holes
    .filter(({ walledSides }) => walledSides.length === 0)
    .map(({ corners }) => corners.map((corner) => moved(corner, { x: -x, z: -z })));
}
