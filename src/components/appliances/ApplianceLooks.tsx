import type { ReactNode } from "react";

import { APPLIANCES } from "../../lib/plan/furniture/appliances.ts";
import type { Appliance, ApplianceLook, RangeTop } from "../../lib/plan/furniture/appliances.ts";
import type { Hinge } from "../../lib/plan/furniture/cabinets.ts";
import { BacksplashChoice } from "../cabinets/BacksplashChoice.tsx";
import { CountertopChoice } from "../cabinets/CountertopChoice.tsx";
import { LookRow } from "../cabinets/LookRow.tsx";
import { Switch } from "../Switch.tsx";
import { FinishChoice } from "./FinishChoice.tsx";

type ApplianceLooksProps = { appliance: Appliance; onChange: (look: ApplianceLook) => void };

const TOPS: { value: RangeTop; label: string }[] = [
  { value: "gas", label: "Gas" },
  { value: "smooth", label: "Smooth" },
  { value: "coil", label: "Coil" },
];
const HINGE_SIDES: { value: Hinge; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];

export function ApplianceLooks({ appliance, onChange }: ApplianceLooksProps): ReactNode {
  const { type, finish, top = "gas", hinge = "left", countertop } = appliance;
  const { chooses } = APPLIANCES[type];
  return (
    <div className="cabinet-looks">
      {chooses === "top" && (
        <LookRow label="Cooktop">
          <Switch label="Cooktop" options={TOPS} value={top} onChange={(next) => onChange({ top: next })} />
        </LookRow>
      )}
      {chooses === "hinge" && (
        <LookRow label="Hinges">
          <Switch
            label="Side of the hinges"
            options={HINGE_SIDES}
            value={hinge}
            onChange={(next) => onChange({ hinge: next })}
          />
        </LookRow>
      )}
      <FinishChoice chosen={finish} onChoose={(next) => onChange({ finish: next })} />
      {chooses === "countertop" && (
        <>
          <CountertopChoice chosen={countertop} onChoose={(next) => onChange({ countertop: next })} />
          {countertop && (
            <BacksplashChoice chosen={countertop.backsplash} onChoose={(next) => onChange({ backsplash: next })} />
          )}
        </>
      )}
    </div>
  );
}
