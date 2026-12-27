import type { ReactNode } from "react";

import { centroidOf, polygonArea } from "../../../lib/plan/geometry.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { pointsOf } from "../plan/shapes.ts";
import type { Drawing } from "./drawing.ts";

type RoomMarksProps = { drawing: Drawing; units: Units; pixelsPerMeter: number };

const NAME_SIZE = 13;
const LINE = 1.25;

export function RoomMarks({ drawing, units, pixelsPerMeter }: RoomMarksProps): ReactNode {
  const { sketch, chosen } = drawing;
  const size = NAME_SIZE / pixelsPerMeter;
  return withKeys(sketch.rooms, ({ name }) => name).map(({ key, item: { name, corners } }, index) => {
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
