import type { ReactNode } from "react";

import { CABINET_COLORS, canChooseHinge } from "../../lib/plan/furniture/cabinets.ts";
import type { Cabinet, CabinetLook, Hinge } from "../../lib/plan/furniture/cabinets.ts";
import { canHaveCountertop, needsCountertop } from "../../lib/plan/furniture/countertops.ts";
import { Switch } from "../Switch.tsx";
import { BacksplashChoice } from "./BacksplashChoice.tsx";
import { BuiltInLooks } from "./BuiltInLooks.tsx";
import { CountertopChoice } from "./CountertopChoice.tsx";
import { DoorLooks } from "./DoorLooks.tsx";
import { LookRow } from "./LookRow.tsx";
import { VanityLooks } from "./VanityLooks.tsx";

type CabinetLooksProps = { cabinet: Cabinet; onChange: (look: CabinetLook) => void };

const HINGE_SIDES: { value: Hinge; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];

export function CabinetLooks({ cabinet, onChange }: CabinetLooksProps): ReactNode {
  const { hinge, style } = cabinet;
  const isMirrored = cabinet.type === "medicine";
  return (
    <div className="cabinet-looks">
      {canChooseHinge(cabinet) && (
        <LookRow label="Hinges">
          <Switch
            label="Side of the hinges"
            options={HINGE_SIDES}
            value={hinge}
            onChange={(next) => onChange({ hinge: next })}
          />
        </LookRow>
      )}
      {!isMirrored && <DoorLooks chosen={style} onChange={(next) => onChange({ style: next })} />}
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
            onClick={() => onChange({ style: isMirrored ? { color } : { ...style, color } })}
          />
        ))}
      </div>
      {canHaveCountertop(cabinet.type) && (
        <CountertopChoice
          chosen={style.countertop}
          isNeeded={needsCountertop(cabinet.type)}
          onChoose={(countertop) => onChange({ style: { ...style, countertop } })}
        />
      )}
      {canHaveCountertop(cabinet.type) && style.countertop && (
        <BacksplashChoice
          chosen={style.countertop.backsplash}
          isLow={cabinet.type === "vanity"}
          onChoose={(backsplash) => onChange({ backsplash })}
        />
      )}
      <VanityLooks cabinet={cabinet} onChange={onChange} />
      <BuiltInLooks cabinet={cabinet} onChange={onChange} />
    </div>
  );
}
