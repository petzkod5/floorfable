import type { ReactNode } from "react";

import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import type { Units } from "../../lib/plan/units.ts";
import { shownFloor } from "./home.ts";
import type { Home } from "./home.ts";
import { PlanSection } from "./PlanSection.tsx";
import { RoofSection } from "./RoofSection.tsx";
import { RoomTable } from "./RoomTable.tsx";
import { Warnings } from "./Warnings.tsx";

type PlanDetailsProps = {
  home: Home;
  units: Units;
  busy: boolean;
  onChangeUnits: (units: Units) => void;
  onReadAgain: (picture: Blob) => void;
  onChangeRoof: (roof: RoofPlan) => void;
};

export function PlanDetails({
  home,
  units,
  busy,
  onChangeUnits,
  onReadAgain,
  onChangeRoof,
}: PlanDetailsProps): ReactNode {
  const floor = shownFloor(home);
  return (
    <>
      <PlanSection floor={floor} units={units} busy={busy} onChangeUnits={onChangeUnits} onReadAgain={onReadAgain} />
      <RoomTable plan={floor.plan} units={units} />
      <RoofSection roof={home.roof} onChange={onChangeRoof} />
      <Warnings warnings={[...floor.plan.warnings, ...home.house.warnings]} />
    </>
  );
}
