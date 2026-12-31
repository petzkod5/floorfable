import { useId, useMemo } from "react";
import type { ReactNode } from "react";

import { areasOn } from "../../../lib/house/areas-on.ts";
import { cutOut, triangulate } from "../../../lib/house/cut.ts";
import { hasFloorToLay } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { overheadOf } from "../../../lib/house/shell.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import { FloorPatterns } from "./FloorPatterns.tsx";
import { patternFor } from "./pattern-for.ts";
import { pathAround, pointsOf } from "./shapes.ts";

export function AreaFloors({ level, flooring }: { level: Level; flooring: LaidFloor[] }): ReactNode {
  const id = useId();
  const areas = areasOn(level, flooring);
  const ground = useMemo(() => pathAround(floorToLayOn(level)), [level]);
  if (areas.length === 0) {
    return null;
  }
  return (
    <>
      <defs>
        <clipPath id={`${id}ground`}>
          <path d={ground} />
        </clipPath>
        <FloorPatterns id={id} finishes={areas} />
      </defs>
      <g clipPath={`url(#${id}ground)`}>
        {areas.map((area) => (
          <g key={area.id} className="plan-area">
            <polygon className="plan-area-under" points={pointsOf(area.corners)} />
            <polygon
              className="plan-floor"
              data-chosen=""
              style={{ fill: area.color }}
              points={pointsOf(area.corners)}
            />
            <polygon className="plan-floor-pattern" fill={patternFor(id, area)} points={pointsOf(area.corners)} />
          </g>
        ))}
      </g>
    </>
  );
}

function floorToLayOn(level: Level): ReturnType<typeof cutOut> {
  const { rooms } = level.placed;
  const bare = rooms.filter((room) => !hasFloorToLay(room)).flatMap(({ corners }) => triangulate(corners));
  const holes = [...overheadOf(level).gaps, ...bare];
  return rooms.filter((room) => hasFloorToLay(room)).flatMap(({ corners }) => cutOut(corners, holes));
}
