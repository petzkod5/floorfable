import type { ReactNode } from "react";

import { APPLIANCE_FINISHES, APPLIANCES, FINISH_LOOKS } from "../../lib/plan/furniture/appliances.ts";
import type { Appliance, ApplianceLook, RangeTop } from "../../lib/plan/furniture/appliances.ts";
import type { Hinge } from "../../lib/plan/furniture/cabinets.ts";
import { CountertopChoice } from "../cabinets/CountertopChoice.tsx";
import { LookRow } from "../cabinets/LookRow.tsx";
import { Switch } from "../Switch.tsx";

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
      <LookRow label="Finish">
        <span>{FINISH_LOOKS[finish].name}</span>
      </LookRow>
      <div className="paint-colors cabinet-colors" role="group" aria-label="Finish">
        {APPLIANCE_FINISHES.map((choice) => {
          const { name, color } = FINISH_LOOKS[choice];
          return (
            <button
              key={choice}
              type="button"
              className="paint-color"
              style={{ backgroundColor: color }}
              title={name}
              aria-label={name}
              aria-pressed={choice === finish}
              onClick={() => onChange({ finish: choice })}
            />
          );
        })}
      </div>
      {chooses === "countertop" && (
        <CountertopChoice chosen={countertop} onChoose={(next) => onChange({ countertop: next })} />
      )}
    </div>
  );
}
