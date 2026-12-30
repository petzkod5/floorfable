import type { ReactNode } from "react";

import type { Cabinet, CabinetLook, CabinetStyle } from "../../../lib/plan/furniture/cabinets.ts";
import { withBacksplash } from "../../../lib/plan/furniture/countertops.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { CabinetLooks } from "../../cabinets/CabinetLooks.tsx";
import { CabinetSizes } from "../../cabinets/CabinetSizes.tsx";
import type { CabinetChange } from "./making-cabinet.ts";

type CabinetChoicesProps = { cabinet: Cabinet; units: Units; onChange: (changed: CabinetChange) => void };

function styleAfter(
  before: CabinetStyle,
  style: CabinetLook["style"],
  backsplash: CabinetLook["backsplash"],
): CabinetStyle {
  if (!style && backsplash === undefined) {
    return before;
  }
  const next = { ...before, ...style };
  return { ...next, countertop: withBacksplash(next.countertop, backsplash, before.countertop) };
}

export function CabinetChoices({ cabinet, units, onChange }: CabinetChoicesProps): ReactNode {
  return (
    <>
      <CabinetSizes cabinet={cabinet} units={units} onChange={onChange} />
      <CabinetLooks
        cabinet={cabinet}
        onChange={({ hinge, style, backsplash, ...builtIns }) =>
          onChange({ ...builtIns, hinge: hinge ?? cabinet.hinge, style: styleAfter(cabinet.style, style, backsplash) })
        }
      />
    </>
  );
}
