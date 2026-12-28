import type { ReactNode } from "react";

import type { DrawnRoom } from "../../../lib/draw/sketch.ts";
import { centroidOf, polygonArea } from "../../../lib/plan/geometry.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { pointsOf } from "../plan/shapes.ts";
import type { Drawing } from "./drawing.ts";
import type { RoomKeys } from "./use-room-keys.ts";

type RoomMarksProps = {
  drawing: Pick<Drawing, "tool" | "chosen" | "onChoose">;
  rooms: DrawnRoom[];
  keys: RoomKeys;
  units: Units;
  pixelsPerMeter: number;
};

const NAME_SIZE = 13;
const LINE = 1.25;

export function RoomMarks({ drawing, rooms, keys, units, pixelsPerMeter }: RoomMarksProps): ReactNode {
  const { tool, chosen, onChoose } = drawing;
  const size = NAME_SIZE / pixelsPerMeter;
  return withKeys(rooms, ({ name }) => name).map(({ key, item: { name, corners } }, index) => {
    const { x, z } = centroidOf(corners);
    const area = formatArea(polygonArea(corners), units);
    const isChosen = index === chosen;
    const className = isChosen ? "draw-room chosen" : "draw-room";
    const canMove = tool === "choose" || (tool === "room" && isChosen);
    const shape = (
      <>
        <polygon points={pointsOf(corners)} strokeWidth={3 / pixelsPerMeter} />
        <text x={x} y={z} fontSize={size}>
          {name}
          <tspan x={x} dy={size * LINE}>
            {area}
          </tspan>
        </text>
      </>
    );
    return canMove ? (
      <g
        key={key}
        className={className}
        role="button"
        tabIndex={0}
        aria-pressed={isChosen}
        aria-label={`${name}, ${area}`}
        onFocus={() => onChoose(index)}
        onBlur={() => keys.settle()}
        onKeyDown={(event) => keys.press(event, index)}
      >
        {shape}
      </g>
    ) : (
      <g key={key} className={className}>
        {shape}
      </g>
    );
  });
}
