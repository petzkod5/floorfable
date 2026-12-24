import { use } from "react";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { EntryRef } from "./entry.ts";
import { Mat } from "./Mat.tsx";
import { NorthArrow } from "./NorthArrow.tsx";
import { StageLookContext } from "./stage-look.ts";
import { Sweep } from "./Sweep.tsx";

type GroundProps = {
  plan: Plan;
  size: number;
  units: Units;
  arrowFacing: number | null;
  walking: boolean;
  entry: EntryRef;
};

const METERS_PER_YARD = 0.9144;

export function Ground({ plan, size, units, arrowFacing, walking, entry }: GroundProps): ReactNode {
  const { ground, cloth, line, shadow } = use(StageLookContext);
  if (ground === "sweep") {
    return <Sweep plan={plan} size={size} shadow={shadow} walking={walking} entry={entry} />;
  }
  return (
    <>
      <Mat size={size} cell={units === "ft" ? METERS_PER_YARD : 1} cloth={cloth} line={line ?? cloth} />
      {arrowFacing !== null && <NorthArrow plan={plan} facing={arrowFacing} />}
    </>
  );
}
