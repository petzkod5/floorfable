import { useId } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import type { PlanScale } from "../plan/plan-scale.ts";
import { GRID_SQUARE } from "./grid-square.ts";

export function SheetGrid({ scale, units }: { scale: PlanScale; units: Units }): ReactNode {
  const id = useId();
  const side = GRID_SQUARE[units];
  const { left, top, width, height, pixelsPerMeter } = scale;
  return (
    <>
      <pattern id={id} width={side} height={side} patternUnits="userSpaceOnUse">
        <path className="sheet-line" d={`M0 ${side}V0H${side}`} strokeWidth={1 / pixelsPerMeter} />
      </pattern>
      <rect
        className="sheet"
        x={left}
        y={top}
        width={width / pixelsPerMeter}
        height={height / pixelsPerMeter}
        fill={`url(#${id})`}
      />
    </>
  );
}
