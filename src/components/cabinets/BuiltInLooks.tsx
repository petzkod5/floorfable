import type { ReactNode } from "react";

import { canHaveCooktop } from "../../lib/plan/furniture/built-ins.ts";
import type { Cooktop, OvenChoice } from "../../lib/plan/furniture/built-ins.ts";
import type { Cabinet, CabinetLook } from "../../lib/plan/furniture/cabinets.ts";
import { FinishChoice } from "../appliances/FinishChoice.tsx";
import { Switch } from "../Switch.tsx";
import { LookRow } from "./LookRow.tsx";

type BuiltInLooksProps = { cabinet: Cabinet; onChange: (look: CabinetLook) => void };

const OVENS: { value: OvenChoice; label: string }[] = [
  { value: "oven-and-microwave", label: "With microwave" },
  { value: "double-oven", label: "Double" },
  { value: "single-oven", label: "Single" },
];
const COOKTOPS: { value: Cooktop | "none"; label: string }[] = [
  { value: "none", label: "None" },
  { value: "gas", label: "Gas" },
  { value: "smooth", label: "Smooth" },
];

export function BuiltInLooks({ cabinet, onChange }: BuiltInLooksProps): ReactNode {
  const { ovens, cooktop = "none", finish } = cabinet;
  return (
    <>
      {ovens && (
        <LookRow label="Oven">
          <Switch label="Oven" options={OVENS} value={ovens} onChange={(next) => onChange({ ovens: next })} />
        </LookRow>
      )}
      {canHaveCooktop(cabinet) && (
        <LookRow label="Cooktop">
          <Switch
            label="Cooktop"
            options={COOKTOPS}
            value={cooktop}
            onChange={(next) => onChange({ cooktop: next === "none" ? null : next })}
          />
        </LookRow>
      )}
      {finish && <FinishChoice chosen={finish} onChoose={(next) => onChange({ finish: next })} />}
    </>
  );
}
