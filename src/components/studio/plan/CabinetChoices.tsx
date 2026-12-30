import type { ReactNode } from "react";

import type { Cabinet } from "../../../lib/plan/furniture/cabinets.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { CabinetLooks } from "../../cabinets/CabinetLooks.tsx";
import { CabinetSizes } from "../../cabinets/CabinetSizes.tsx";
import type { CabinetChange } from "./making-cabinet.ts";

type CabinetChoicesProps = { cabinet: Cabinet; units: Units; onChange: (changed: CabinetChange) => void };

export function CabinetChoices({ cabinet, units, onChange }: CabinetChoicesProps): ReactNode {
  return (
    <>
      <CabinetSizes cabinet={cabinet} units={units} onChange={onChange} />
      <CabinetLooks
        cabinet={cabinet}
        onChange={({ hinge, style, ...builtIns }) =>
          onChange({
            ...builtIns,
            hinge: hinge ?? cabinet.hinge,
            style: style ? { ...cabinet.style, ...style } : cabinet.style,
          })
        }
      />
    </>
  );
}
