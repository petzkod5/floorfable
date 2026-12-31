import type { ReactNode } from "react";

import type { Size } from "../../../lib/plan/furniture/catalog.ts";
import { BASINS, basinSpots, TAP_BEHIND_BASIN } from "../../../lib/plan/furniture/vanities.ts";
import type { Vanity } from "../../../lib/plan/furniture/vanities.ts";

const TAP = 0.025;
const SPOUT = 0.11;

export function BasinMarks({ size, vanity }: { size: Size; vanity: Vanity }): ReactNode {
  const { width, depth, corner } = BASINS[vanity.basin];
  return basinSpots(size, vanity).map(({ x, z }) => (
    <g key={x}>
      <rect x={x - width / 2} y={z - depth / 2} width={width} height={depth} rx={corner.x} ry={corner.z} />
      <circle cx={x} cy={z - TAP_BEHIND_BASIN} r={TAP} />
      <line x1={x} x2={x} y1={z - TAP_BEHIND_BASIN + TAP} y2={z - TAP_BEHIND_BASIN + SPOUT} />
    </g>
  ));
}
