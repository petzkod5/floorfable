import type { ReactNode } from "react";

import type { DrawnRoom } from "../../../lib/draw/sketch.ts";
import { centroidOf, polygonArea } from "../../../lib/plan/geometry.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { pointsOf } from "../plan/shapes.ts";

type RoomMarksProps = { rooms: DrawnRoom[]; chosen: number | null; units: Units; pixelsPerMeter: number };

const NAME_SIZE = 13;
const LINE = 1.25;

export function RoomMarks({ rooms, chosen, units, pixelsPerMeter }: RoomMarksProps): ReactNode {
  const size = NAME_SIZE / pixelsPerMeter;
  return withKeys(rooms, ({ name }) => name).map(({ key, item: { name, corners } }, index) => {
    const { x, z } = centroidOf(corners);
    return (
      <g key={key} className={index === chosen ? "draw-room chosen" : "draw-room"}>
        <polygon points={pointsOf(corners)} strokeWidth={3 / pixelsPerMeter} />
        <text x={x} y={z} fontSize={size}>
          {name}
          <tspan x={x} dy={size * LINE}>
            {formatArea(polygonArea(corners), units)}
          </tspan>
        </text>
      </g>
    );
  });
}
