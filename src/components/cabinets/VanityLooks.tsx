import type { ReactNode } from "react";

import type { Cabinet, CabinetLook, Hinge } from "../../lib/plan/furniture/cabinets.ts";
import { canChooseDrawerSide, TAP_FINISHES, TAP_LOOKS } from "../../lib/plan/furniture/vanities.ts";
import type { BasinShape, Vanity, VanityFronts } from "../../lib/plan/furniture/vanities.ts";
import { Switch } from "../Switch.tsx";
import { LookRow } from "./LookRow.tsx";

type VanityLooksProps = { cabinet: Cabinet; onChange: (look: CabinetLook) => void };

const FRONTS: { value: VanityFronts; label: string }[] = [
  { value: "doors", label: "Doors" },
  { value: "drawers", label: "Drawers" },
  { value: "doors-and-drawers", label: "Both" },
];
const DRAWER_SIDES: { value: Hinge; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];
const BASIN_CHOICES: { value: BasinShape; label: string }[] = [
  { value: "oval", label: "Oval" },
  { value: "rectangular", label: "Rectangular" },
];

export function VanityLooks({ cabinet, onChange }: VanityLooksProps): ReactNode {
  const { vanity } = cabinet;
  if (!vanity) {
    return null;
  }
  const change = (changed: Partial<Vanity>): void => onChange({ vanity: { ...vanity, ...changed } });
  return (
    <>
      <LookRow label="Fronts">
        <Switch
          label="Doors or drawers"
          options={FRONTS}
          value={vanity.fronts}
          onChange={(fronts) => change({ fronts })}
        />
      </LookRow>
      {canChooseDrawerSide(cabinet) && (
        <LookRow label="Drawers on the">
          <Switch
            label="Side of the drawers"
            options={DRAWER_SIDES}
            value={vanity.drawersOn}
            onChange={(drawersOn) => change({ drawersOn })}
          />
        </LookRow>
      )}
      <LookRow label="Basin">
        <Switch
          label="Shape of the basin"
          options={BASIN_CHOICES}
          value={vanity.basin}
          onChange={(basin) => change({ basin })}
        />
      </LookRow>
      <LookRow label="Tap">
        <span>{TAP_LOOKS[vanity.tap].name}</span>
      </LookRow>
      <div className="paint-colors cabinet-colors" role="group" aria-label="Finish of the tap">
        {TAP_FINISHES.map((tap) => (
          <button
            key={tap}
            type="button"
            className="paint-color"
            style={{ backgroundColor: TAP_LOOKS[tap].color }}
            title={TAP_LOOKS[tap].name}
            aria-label={TAP_LOOKS[tap].name}
            aria-pressed={tap === vanity.tap}
            onClick={() => change({ tap })}
          />
        ))}
      </div>
    </>
  );
}
