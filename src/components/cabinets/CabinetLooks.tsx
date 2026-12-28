import type { ReactNode } from "react";

import { CABINET_COLORS, canChooseHinge } from "../../lib/plan/furniture/cabinets.ts";
import type { Cabinet, CabinetLook, DoorStyle, HandleStyle, Hinge } from "../../lib/plan/furniture/cabinets.ts";
import { canHaveCountertop } from "../../lib/plan/furniture/countertops.ts";
import { Switch } from "../Switch.tsx";
import { CountertopChoice } from "./CountertopChoice.tsx";

type CabinetLooksProps = { cabinet: Cabinet; onChange: (look: CabinetLook) => void };

const HINGE_SIDES: { value: Hinge; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];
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

export function CabinetLooks({ cabinet, onChange }: CabinetLooksProps): ReactNode {
  const { hinge, style } = cabinet;
  return (
    <div className="cabinet-looks">
      {canChooseHinge(cabinet) && (
        <Row label="Hinges">
          <Switch
            label="Side of the hinges"
            options={HINGE_SIDES}
            value={hinge}
            onChange={(next) => onChange({ hinge: next })}
          />
        </Row>
      )}
      <Row label="Doors">
        <Switch
          label="Door style"
          options={DOORS}
          value={style.door}
          onChange={(door) => onChange({ style: { ...style, door } })}
        />
      </Row>
      <Row label="Handles">
        <Switch
          label="Handle style"
          options={HANDLES}
          value={style.handle}
          onChange={(handle) => onChange({ style: { ...style, handle } })}
        />
      </Row>
      <div className="paint-colors cabinet-colors" role="group" aria-label="Color">
        {CABINET_COLORS.map(({ name, color }) => (
          <button
            key={color}
            type="button"
            className="paint-color"
            style={{ backgroundColor: color }}
            title={name}
            aria-label={name}
            aria-pressed={style.color.toLowerCase() === color}
            onClick={() => onChange({ style: { ...style, color } })}
          />
        ))}
      </div>
      {canHaveCountertop(cabinet.type) && (
        <CountertopChoice
          chosen={style.countertop}
          onChoose={(countertop) => onChange({ style: { ...style, countertop } })}
        />
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <div className="cabinet-row">
      <span aria-hidden="true">{label}</span>
      {children}
    </div>
  );
}
