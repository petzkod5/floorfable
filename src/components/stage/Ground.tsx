import type { ReactNode } from "react";

import type { Spot } from "../../lib/plan/geometry.ts";
import type { Plan } from "../../lib/plan/model.ts";
import type { Units } from "../../lib/plan/units.ts";
import { Mat } from "./Mat.tsx";
import { NorthArrow } from "./NorthArrow.tsx";

type GroundProps = { plan: Plan; size: number; units: Units; arrowFacing: number | null; holes: Spot[][] };

const METERS_PER_YARD = 0.9144;

export function Ground({ plan, size, units, arrowFacing, holes }: GroundProps): ReactNode {
  return (
    <>
      <Mat size={size} cell={units === "ft" ? METERS_PER_YARD : 1} holes={holes} />
      {arrowFacing !== null && <NorthArrow plan={plan} facing={arrowFacing} />}
    </>
  );
}
