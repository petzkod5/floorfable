import type { ReactNode } from "react";

import type { CabinetStyle, DoorStyle, HandleStyle } from "../../lib/plan/furniture/cabinets.ts";
import { Switch } from "../Switch.tsx";
import { LookRow } from "./LookRow.tsx";

type DoorLooksProps = { chosen: CabinetStyle; onChange: (style: CabinetStyle) => void };

const DOORS: { value: DoorStyle; label: string }[] = [
  { value: "flat", label: "Flat" },
  { value: "shaker", label: "Shaker" },
  { value: "raised", label: "Raised" },
];
const HANDLES: { value: HandleStyle; label: string }[] = [
  { value: "bar", label: "Bar" },
  { value: "knob", label: "Knob" },
  { value: "none", label: "None" },
];

export function DoorLooks({ chosen, onChange }: DoorLooksProps): ReactNode {
  return (
    <>
      <LookRow label="Doors">
        <Switch
          label="Door style"
          options={DOORS}
          value={chosen.door}
          onChange={(door) => onChange({ ...chosen, door })}
        />
      </LookRow>
      <LookRow label="Handles">
        <Switch
          label="Handle style"
          options={HANDLES}
          value={chosen.handle}
          onChange={(handle) => onChange({ ...chosen, handle })}
        />
      </LookRow>
    </>
  );
}
