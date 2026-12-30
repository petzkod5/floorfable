import { useId } from "react";
import type { ReactNode } from "react";

import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { floorFor } from "../../../lib/materials.ts";
import { finishAt, floorPlaceOf } from "../../../lib/plan/flooring/flooring.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { FloorPatterns } from "./FloorPatterns.tsx";
import { patternFor } from "./pattern-for.ts";
import { pointsOf } from "./shapes.ts";

type FloorMarksProps = { level: Level; flooring: LaidFloor[] };

export function FloorMarks({ level, flooring }: FloorMarksProps): ReactNode {
  const id = useId();
  const { plan, placed, storey } = level;
  const finishes = plan.rooms.map((room) => finishAt(flooring, floorPlaceOf(room, storey)));
  const rooms = placed.rooms.map((room, index) => ({ ...room, finish: finishes[index] ?? null }));
  return (
    <>
      <defs>
        <FloorPatterns id={id} finishes={finishes.filter((finish) => finish !== null)} />
      </defs>
      {withKeys(rooms, ({ name }) => name).map(({ key, item: { finish, ...room } }) => (
        <g key={key}>
          <polygon
            className={isOpenBelow(room) ? "plan-hole" : "plan-floor"}
            data-floor={floorFor(room.kind)}
            data-chosen={finish ? "" : undefined}
            style={finish ? { fill: finish.color } : undefined}
            points={pointsOf(room.corners)}
          />
          {finish && (
            <polygon className="plan-floor-pattern" fill={patternFor(id, finish)} points={pointsOf(room.corners)} />
          )}
        </g>
      ))}
    </>
  );
}
